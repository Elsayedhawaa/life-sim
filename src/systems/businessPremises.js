import{facilityBackOfficeRent}from '../data/facilityBackOfficeRents.js';
/* ============================================================================
   World Life 2.0 — v2.11 W3: Business Premises (businessPremises.js)

   A business is linked to a premises: an owned or rented property unit,
   a rented commercial unit from the catalogue below, or run from home.
   This file is the one place that knows the premises rules, so the
   monthly P&L (Worker 1's computeBusinessMonth), the events and the UI
   all read the same numbers:

   - RENT CHARGED = RENT SHOWN (Verdant hold-the-line): the monthly rent
     a business pays is exactly biz.premises.monthlyRentLocal. A rent
     review/renewal only changes what is charged when the player ACCEPTS
     the new rent (acceptBusinessRentReview writes it into that field);
     until then the old rent is charged and the old rent is shown.
   - RUN FROM HOME: no rent, revenue x0.8, level capped at 2 (a home
     business cannot grow past a small operation).
   - CONDITION: starts 90, decays -5/yr (like cars). Condition < 60 ->
     revenue x0.85; < 40 -> revenue x0.7. A repair costs one month of the
     place's own Repairs and upkeep line for every 10 condition points it
     restores, and restores to 100 (v607: it read 5% of the unit's value,
     which on a launched unit was a figure nobody had).
   - OWNED property premises: no rent, condition tracked on the business
     AND on the property record (repairing one repairs the other).

   Shared business-access helpers (businessesOf, bizStaffCount, etc.)
   live here too, because the v2.10 base still stores a single business
   as S.career.business while v2.11 stores S.career.businesses[]: every
   reader below works with BOTH shapes, so the events and the gates
   keep working before and after Worker 1 lands businessEngine.js.
   ========================================================================== */

import { nextId, recordJournal, walletMove, ensureExtendedState } from '../core/schema.js';
import { ownerRotaMinutes } from './businessCapacity.js';
import { getCountry, countryNameInSentence, formatMoney, COUNTRIES, unknownCountryStrict, aboutMoney } from '../data/countries.js';
import { convertCurrency } from '../data/economy.js';
import { DISTRICT_CENSUS } from '../data/supermarketDemand.js';
import { cityForDistrict, commercialFor, eraFactor, shopRentFor } from '../data/propertyMarket.js';
import { RETAIL_RENT_ROWS } from '../data/egyptDevelopmentCosts.js';
import { shopDemand, sameDistrictShops } from './shopDemand.js';
import { BUSINESS_HOME_REV_MULT, createBusiness, evaluateBusinessLaunchLight, findVentureRow, isStablePricingState, launchCrewState, memoisedPricing } from './businessEngine.js';
import { anchoredDoor, doorTakingsFor, districtDoorTable, demandChain, DISTRICTS_NOT_ON_CARD, OPENING_RAMP, SERVICE, DAYS_PER_MONTH, itemsPerPerson } from './companyDemandChain.js';
import { unitHeldBy, unitDistrict, unitRentNow, unitSaleNow } from './propertyDev.js';
import { OWNER_FULL_TIME_HOURS, OWNER_PART_TIME_HOURS } from './businessCapacity.js';
import { businessSizeTier } from './businessManager.js';
import { cloneForPreview, forecastSteadyMonth, computeBusinessMonthFull, launchMonthPreview } from './businessMonthly.js';
import { SHOP_REFUSED } from '../data/shopDemand.js';
import { businessOverheads, repairsUpkeepLocal } from './businessOverheads.js';
import { itemsPerSqmPerDayFor } from '../data/shopVolume.js';
import { getVentureCatalog, anchoredMonthlyDemand, anchoredShopMonthlyDemand, referenceRotaFor, REFERENCE_ROTA_AREA, FOOTFALL_TRADES, stockCatalogIdFor, stockShareFor, shopCounterHeads, shopSalesPerEmployeeUsdV798, shopCeilingPerM2V783, anchorCeilingRatio } from '../data/ventureCatalog.js';
import { catalogLocalPrice } from './catalogPrice.js';
import { itemRoleFor, itemLoadMinutes, settlesFromCatalog, catalogVentureId, openingStockPlan, shelfValueLocal, SHOP_STANDING_ORDER_DAYS } from './businessCatalog.js';
import { shopTicketLocal } from './businessCatalog.js';
import { staffRolesForType, roleWageLocal, SHOP_COUNTER_ROLES_V780, staffCeilingV829, SHOP_WAGE_TYPES } from './businessStaff.js';
import { payrollBases } from './businessCostLines.js';

/* --------------------------------------------------------------------------
   Business access — works with the v2.10 single-business shape AND the
   v2.11 businesses[] shape. S.career.business stays a live mirror of
   businesses[0] (Worker 1 owns the sync); readers never assume one.
   -------------------------------------------------------------------------- */

export function businessesOf(S) {
  if (!S || !S.career) return [];
  if (Array.isArray(S.career.businesses) && S.career.businesses.length) return S.career.businesses;
  if (S.career.business) return [S.career.business];
  return [];
}

/* THE ONE LIST OF BUSINESSES HE STILL RUNS. A closed business stays on the record (dead: true, with its cause and its journal
   line) so the fate scenes and the ledger can name it, but it is not a business any more: it trades nothing, earns nothing and
   loses nothing. Every screen that counts, sums or warns about businesses reads this list, so the portfolio, the Timeline strip,
   the stake card and the Finance tab cannot disagree about which businesses exist. Branches are in it; closed ones are not. */
export function openBusinesses(S) { return businessesOf(S).filter((b) => b && !b.dead); }

/* A company still being planned, prepared or waiting to open has no stock, staff turnover, customers or trading premises to suffer a fire, a theft or a tax inspection. Legacy businesses with no enterprise record count as trading. */
export function businessIsOperating(b) {
  const stage = b && b.enterprise && b.enterprise.stage;
  /* A closed business is history, not a trading shop: no supplier, fire
     or staffing event may land on a dead bookstore. */
  return !!b && !b.dead && !(stage === 'planning' || stage === 'preparing' || stage === 'ready');
}
export function operatingBusinessesOf(S) { return businessesOf(S).filter(businessIsOperating); }

export function businessById(S, id) {
  if (!id) return businessesOf(S)[0] || null;
  return businessesOf(S).find((b) => b && b.id === id) || null;
}

/* Staff: v2.11 staff[] of {id,name,role,wageLocal,morale,skill}; v2.10
   only kept a headcount (biz.employees as a number). */
export function bizStaffList(biz) {
  if (!biz) return [];
  if (Array.isArray(biz.staff)) return biz.staff;
  return [];
}

export function bizStaffCount(biz) {
  if (!biz) return 0;
  if (Array.isArray(biz.staff)) return biz.staff.length;
  if (typeof biz.employees === 'number') return biz.employees;
  return 0;
}

/* Age in months since founding. A pre-v2.11 business carries no founding
   date; it was already trading when the save was made, so it counts as
   established (24 months) rather than brand-new — a tax inspection must
   not be gated out forever on an old save, nor gated in on day one. */
export function bizAgeMonths(S, biz) {
  if (!biz) return 0;
  if (biz.foundedYear !== undefined && biz.foundedYear !== null) {
    const months = (S.year - biz.foundedYear) * 12 + (S.month - (biz.foundedMonth || 1));
    return Math.max(0, months);
  }
  return 24;
}

/* Fill any missing v2.11 contract field with its default, without
   overwriting anything already there. Used as a safety net after a
   business is created (the launcher owns the shape; this only patches
   holes, e.g. a business created by the pre-v2.11 launcher). */
export function ensureBusinessContract(S, biz) {
  if (!biz) return null;
  if (biz.level === undefined || biz.level === null) biz.level = 1;
  if (biz.maxLevel === undefined || biz.maxLevel === null) biz.maxLevel = businessLevelCap(biz); /* v2.20 I4: one cap, from the premises */
  if (biz.volatility === undefined || biz.volatility === null) biz.volatility = 0.25;
  if (typeof biz.repeatRate !== 'number' || Number.isNaN(biz.repeatRate)) biz.repeatRate = 0.5;
  if (biz.mode === undefined || biz.mode === null) biz.mode = 'full_time';
  if (!Array.isArray(biz.staff)) biz.staff = [];
  if (biz.premises === undefined) biz.premises = null;
  if (biz.loanId === undefined) biz.loanId = null;
  if (biz.misses === undefined) biz.misses = 0;
  if (biz.debtLocal === undefined) biz.debtLocal = 0;
  if (biz.monthsLosing === undefined) biz.monthsLosing = 0;
  /* Weak10-B: a shop with no buff record is balanced, not silently
     premium — normalizeBusiness already defaults pricingDir to 0, and
     the two defaults disagreed on what an old shop was charging. */
  if (!biz.buffs) biz.buffs = { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 };
  if (!biz.lastOpUsed) biz.lastOpUsed = { rd: 0, bonus: 0, pricing: 0 };
  if (!Array.isArray(biz.history)) biz.history = [];
  if (biz.heirId === undefined) biz.heirId = null;
  if (biz.remote === undefined) biz.remote = false;
  if (biz.foundedYear === undefined || biz.foundedYear === null) {
    biz.foundedYear = S.year;
    biz.foundedMonth = S.month;
  }
  if (biz.country === undefined || biz.country === null) biz.country = S.country;
  if (biz.city === undefined || biz.city === null) biz.city = S.city;
  return biz;
}

/* --------------------------------------------------------------------------
   Premises factors — the exact numbers Worker 1's computeBusinessMonth
   reads. Keep them here so the P&L, the events and the card agree.
   -------------------------------------------------------------------------- */

/* Revenue multiplier from the premises alone. Home: x0.8 (no shopfront,
   no passing trade). A run-down unit sells less: < 60 -> x0.85, < 40 ->
   x0.7. A home business has no commercial condition to decay, so the
   home factor stands on its own. */
export function premisesRevenueFactor(biz) {
  if (!biz || !biz.premises) return 1;
  if (biz.premises.kind === 'home') return 0.8;
  const cond = Number(biz.premises.conditionPct ?? 100);
  if (cond < 40) return 0.7;
  if (cond < 60) return 0.85;
  return 1;
}

/* A home business cannot grow past level 2 — a small operation run from
   a kitchen table. Any other premises has no cap. This is THE level
   cap (v2.20 I4): displays and expandBusiness both call this one
   function, so the number on the card and the number the gate enforces
   are the same number. biz.maxLevel is only a stored mirror of it
   (refreshed by normalizeBusiness); never read the field for the cap. */
export function businessLevelCap(biz) {
  if (!biz) return 5;
  const p = biz.premises;
  if (!p || p.kind === 'home') return 2;
  /* v560 - A UNIT CARRIES THE LEVEL IT CAN HOLD. Every size on the lease desk prints the level it supports - a small shop
     four, an office floor six - and the gate only ever read "rented means no cap", so the figure on the card was never the
     figure the gate enforced. The unit's own cap is the cap now, found by the label the lease desk wrote on the premises. */
  const label = String(p.label || '').trim().toLowerCase();
  if (label) {
    for (const fam of UNIT_FAMILIES) {
      const size = fam.sizes.find(sz => String(sz.label || '').trim().toLowerCase() === label);
      if (size) return Number.isFinite(size.levelCap) ? size.levelCap : Infinity;
    }
  }
  return Infinity;
}

/* Old name for the same rule — kept so existing callers keep working. */
export const premisesLevelCap = businessLevelCap;

/* The rent the P&L charges this month: exactly monthlyRentLocal, 0 for
   home or owned premises. This is the Verdant hold-the-line field — the
   rent shown on the card and the rent charged are the same field. */
export function premisesMonthlyRentLocal(biz) {
  if (!biz || !biz.premises) return 0;
  return Number(biz.premises.monthlyRentLocal || 0);
}
/* v607 - ONE PLACE OWNS "WHAT UNIT IS THIS BUSINESS IN, AND WHAT DOES IT COST". A lease taken in a month the shop has already
   settled is held for one month (v605) and the premises go back to home until it starts. Every screen that named the unit read
   biz.premises alone, so in that month the Places tab printed Rent a month 0 EGP and drew no Where tile over a save that holds
   a signed Small shop at 3,195: the stored lease was there, the screen could not see it. The facts come from here, so the card
   and the tiles read one record. */
export function premisesFactsFor(biz) {
  const p = biz && biz.premises ? biz.premises : null;
  const held = biz && biz.pendingPremises && biz.pendingPremises.label ? biz.pendingPremises : null;
  const rented = !!(p && p.kind === 'rented');
  const unitLabel = rented ? (p.label || '') : (held ? held.label : '');
  const district = rented ? (p.district || '') : '';
  const rentNow = rented ? Math.round(Number(p.monthlyRentLocal) || 0) : 0;
  const rentHeld = !rented && held ? Math.round(Number(held.monthlyRentLocal) || 0) : 0;
  return { held: !!held, unitLabel, district, rentNow, rentHeld, place: district || unitLabel || '' };
}

/* Yearly decay, -5/yr like cars. Called once per game year per business
   (Worker 1 / the yearly tick owns the call); it catches up if years
   were skipped, and never drops a unit below 5%. */
export function applyPremisesYearlyDecay(S, biz) {
  if (!biz || !biz.premises) return biz;
  if (biz.premises.kind === 'home') return biz;
  const last = Number(biz.premises.lastDecayYear ?? S.year);
  const years = Math.max(0, S.year - last);
  if (years <= 0) return biz;
  biz.premises.conditionPct = Math.max(5, Math.round((biz.premises.conditionPct ?? 90) - 5 * years));
  biz.premises.lastDecayYear = S.year;
  if (typeof biz.premises.unitId === 'string' && biz.premises.unitId.startsWith('dev:')) {
    const du = ((S.propertyDev && S.propertyDev.units) || []).find((x) => 'dev:' + x.id === biz.premises.unitId);
    if (du) du.conditionPct = biz.premises.conditionPct;
  }
  return biz;
}

/* Monthly tick for a rented lease (Worker 1's settlement owns the call):
   counts the lease down. Returns months left, or null for non-rented. */
export function tickBusinessPremisesMonth(S, biz) {
  if (!biz || !biz.premises || biz.premises.kind !== 'rented') return null;
  if (typeof biz.premises.leaseMonthsLeft === 'number' && biz.premises.leaseMonthsLeft > 0) {
    biz.premises.leaseMonthsLeft -= 1;
  }
  return biz.premises.leaseMonthsLeft;
}

/* Which business (if any) uses an owned property as its premises.
   Read by the property card in views.js: "Used by {business name}". */
export function businessUsingProperty(S, propId) {
  if (!propId) return null;
  return businessesOf(S).find((b) => b && b.premises && b.premises.unitId === `prop:${propId}`) || null;
}

/* --------------------------------------------------------------------------
   Commercial catalogue — small per-country rent table.

   v639 - THE US BASE RENTS BELOW ARE DESIGN ESTIMATES, NOT SOURCED. Nothing in the code backs the $300 shop (about $7.4 per
   sq ft a year for 45 m2). The sourced range found, for the gap to be seen without re-fetching: Cushman & Wakefield US
   Retail MarketBeat Q2 2025, shopping-centre asking rent, national $24.99 per sq ft a year (about $1,009 a month for 45 m2),
   Midwest $18.93, Akron $13.59 (about $549), https://assets.cushmanwakefield.com/-/media/cw/marketbeat-pdfs/2025/q2/us-reports/national/q2-2025-us-retail-marketbeat.pdf?rev=8a41d257da0a4a66b0af31ff1fe98017 .
   Those are shopping-centre asking rents in metro markets, an upper bound for the modest unit described here. Every country
   multiplier is relative to this base and is not sourced either (Savills UK high street and shopping centre 2025,
   GBP 31.09 per sq ft a year, about GBP 1,255 a month for 45 m2, against the 3.2 multiplier,
   https://pdf.euro.savills.co.uk/uk/commercial-retail-uk/hs-and-sc-spotlight---february-2026.pdf ). Egypt does not use this
   table; it reads the sourced COMMERCIAL_MARKET sheet. No figure here was changed.
   WHY THESE NUMBERS: the base rents are 2026 USD for a modest
   neighbourhood unit in an average US town — a market stall ($120/mo),
   a small shop ($300/mo), a small office ($450/mo), a workshop /
   warehouse ($650/mo). They are NOT prime high-street rents: a small
   shop in the $150-400/mo band is a side-street unit, not a mall unit.
   The country multiplier is the relative commercial-rent level against
   that US average (London / Singapore / Zurich / Tokyo high; Cairo /
   Mumbai / Istanbul / Sao Paulo low; Gulf mid-high). The local rent is
   then convertCurrency(usd x multiplier, 'usa' -> country, year), so
   the game prices it in the player's own currency and era, the same
   way it prices startup capital. A small Cairo shop lands near
   7,000-8,000 EGP/mo; a small London shop near $950/mo — both
   plausible for a modest unit in 2026.
   Value (for repair cost) is the unit's capital value on the same
   basis: roughly 15-20 years of rent for a shop/office, less for a
   stall.
   -------------------------------------------------------------------------- */

export const COMMERCIAL_PREMISES_TYPES = [
  {
    id: 'comm_stall', kind: 'stall', label: 'Market Stall',
    areaM2: 6, rentUsd2026: 120, valueUsd2026: 9000,
    desc: 'A pitch in the local market. Cheap, busy, and weather-dependent.',
  },
  {
    id: 'comm_shop', kind: 'shop', label: 'Small Shop',
    areaM2: 45, rentUsd2026: 300, valueUsd2026: 65000,
    desc: 'A street-level shop with a window and passing trade.',
  },
  {
    id: 'comm_office', kind: 'office', label: 'Small Office',
    areaM2: 60, rentUsd2026: 450, valueUsd2026: 130000,
    desc: 'A plain office floor, desks, a door, and a sign outside.',
  },
  {
    id: 'comm_workshop', kind: 'workshop', label: 'Workshop / Warehouse',
    areaM2: 180, rentUsd2026: 650, valueUsd2026: 160000,
    desc: 'Space for machines, stock and deliveries, out of the centre.',
  },
];

/* Relative commercial-rent level vs the US average (= 1.0), 2026.
   Countries not listed here default to 1.0. */
export const COMMERCIAL_RENT_MULTIPLIER = {
  egy: 0.55, sau: 1.1, uae: 1.5, gbr: 3.2, usa: 1.0, deu: 1.6,
  can: 1.2, aus: 1.3, nld: 1.8, fra: 1.9, jpn: 2.0, ita: 1.2,
  sgp: 2.4, bra: 0.6, ind: 0.5, che: 2.8, swe: 1.7, tur: 0.6,
};

function rentMultFor(countryId) {
  return Number(COMMERCIAL_RENT_MULTIPLIER[countryId] ?? 1.0);
}

function localiseUsd(S, usd2026, countryId) {
  return Math.max(1, Math.round(convertCurrency(usd2026 * rentMultFor(countryId), 'usa', countryId, S.year)));
}

/* Every premises a business in this country could take: the 4 rented
   commercial units (with the rent that WILL be charged, in local money)
   plus each owned property in this country (no rent — the player
   already owns it — condition taken from the property record).
   Every unit carries the city it is in (cityId, or the player's city
   when none is given): a branch only ever offers units in its own
   city, and rentBusinessPremises refuses a unit from another city. */

/* --------------------------------------------------------------------------
   v556 — A BUSINESS GROWS UP, NOT ONLY SIDEWAYS. The rented list used to be four units for every business in every
   city: a market stall, a 45 m2 shop, a 60 m2 office and a 180 m2 workshop, and nothing bigger. So the only way to grow
   was another small branch, and a roastery could never become a roasting plant.

   Now each family is a ladder of sizes, and the business's own type decides which families it is offered. Rent is the
   area times the city's OWN commercial rent per square metre, so the same unit costs different money in Cairo and
   Alexandria instead of the identical figure everywhere:

   - shop and office rents come from COMMERCIAL_MARKET, the sourced per-sqm asking rents for the city (Cairo New Cairo
     shop 1,286 and office 1,200 a m2 a month, Alexandria shop 459 and office 206, both November 2026 asks).
   - industrial space has no city sheet in the game, so it uses the one sourced industrial figure: EGP 200 a m2 a month,
     the median of 26 ready warehouses in 10th of Ramadan, SANAD, 30 October 2026, moved to the city by the same ratio
     its shop rent bears to Cairo's.
   - a city with neither figure keeps the old USD baseline for that unit kind, so a UK branch still rents at the old
     price until a UK per-sqm source is added; the comment says so rather than pretending it is sourced.
   -------------------------------------------------------------------------- */
/* v699 RULING (parent, 5 Dec 2026): A LICENSED PRACTICE OPENS ON AN OFFICE FLOOR SIZED FROM ITS LAWYERS, NOT ON A SHOP RUNG.
   law_firm was in no family at all, so it opened in the shop family's smallest unit - 45 m2, which is a shop's floor, not a
   nine-lawyer practice's - and that is why a US firm paying 990 a month could bill 125,069 out of it. The office family now
   names the trade, and its unit is sized per lawyer rather than picked from the fixed rungs.
   THE AREA, AND WHERE IT COMES FROM. Savills' Legal Tenant 2024 law firm benchmarking report (11 July 2024,
   https://www.savills.us/research_articles/256536/364093-0), analysing over 1,400 Am Law 100 locations against attorney
   numbers reported to The American Lawyer: the average efficiency of Am Law 100 offices is 937 square feet per attorney, and
   "the 500-750 sf/atty target occupancy ratios most firms plan for". 500-750 sf is 46 to 70 square metres; this models the
   middle of that target, 55 m2 per lawyer, on the nine-lawyer practice this trade is - 495 m2. The 937 sf actual is legacy
   space the same report says firms are shedding, so a practice signing a lease today is sized on the target, not on it.
   ONE LAWYER COUNT, ONE PLACE, AND ONE COUNTRY. PRACTICE_FLOOR holds the shape - nine lawyers at 55 m2 - and it is keyed by
   COUNTRY because the source is a United States one. Applying it everywhere is the same fault as the USD placeholder it
   replaces: measured on this tree, a 495 m2 practice floor at Egypt's sourced New Cairo office rent (1,050 a m2) is 519,750 a
   month against 324,396 of takings, and the Egyptian firm is insolvent in month one (-146 per cent) while the American one
   lands at 42.1 and 45.4. An Egyptian practice is not nine American lawyers in a New Cairo tower: it needs its own sourced
   area per lawyer, and until it has one it keeps the unit it has today rather than an imported assumption. A trade that is
   not a licensed practice keeps the fixed office rungs, so nothing else in the game moves. */
export const PRACTICE_FLOOR = {
  usa: { law_firm: { lawyers: 9, m2PerLawyer: 55 } }
};

export const UNIT_FAMILIES = [
  {
    /* v750 - A HOUSEHOLD-GOODS SHOP IS NOT A KIOSK. Every seller rented the shop family, whose smallest unit is 45 square metres,
       so the trade that sells eight household consumables - laundry liquid, storage containers - stood in a kiosk and could carry
       only a kiosk's stock. A neighbourhood household-goods shop is a big floor: Dollar General's own annual report says its stores
       average about 7,500 square feet of selling space and its new format about 8,500, with four fifths of them in towns of 20,000
       people or fewer - which is exactly the neighbourhood shop this trade is. 7,500 sq ft is 697 square metres, so the largest
       unit here is 750 and the smaller two are that floor's half and third: a first shop at 250 square metres, a growing one at 500,
       and a chain-format one at 750. Rent follows the metres at the district's sourced per-square-metre asking rent, so a bigger
       floor costs a bigger rent and nothing is discounted.
       https://www.sec.gov/Archives/edgar/data/29534/000155837025003413/dg-20250131x10k.htm */
    id: 'household_shop', use: 'shop', label: 'Household-goods shop', for: ['enterprise_retail', 'retail', 'retail_shop'],
    sizes: [
      { key: 'small', label: 'Neighbourhood shop', areaM2: 250, levelCap: 4, desc: 'A neighbourhood household-goods shop: aisles, a stock room and a till by the door.' },
      { key: 'medium', label: 'Medium shop', areaM2: 500, levelCap: 6, desc: 'Twice the floor and twice the range, with room to keep stock in the aisles you sell from.' },
      { key: 'large', label: 'Large shop', areaM2: 750, levelCap: 8, desc: 'The floor a chain discount store runs at: a full range under one roof.' }
    ]
  },
  {
    /* v685 - A TRADE MAY LIST A SECOND FORMAT ONLY WHEN THE DATA SAYS WHY, IN WORDS, NEXT TO THE LIST (parent ruling,
     5 Dec 2026). Five trades really are practised both on a high street and on an office floor - law_chambers,
     prop_brokerage, audit_tax_firm, realestate and travel_agency - and each says so below and in the office family.
     The other three are single-format: a print shop on an office floor with no machines is not a print shop, and a
     consultancy behind a shop window is just a shop. */
    id: 'shop', use: 'shop', label: 'Shop', for: ['enterprise_food', 'enterprise_pharmacy', 'shop', 'retail', 'cafe', 'restaurant', 'bakery', 'roastery_chain', 'mobile_shop', 'pharmacy', 'salon', 'barber', 'bookstore', 'fruit_stall', 'ecommerce', 'supermarket', 'gym', 'car_wash', 'pet_grooming', 'photo_studio', 'travel_agency', 'print_shop', 'cyber_cafe', 'video_rental', 'radio_repair', 'dental_center', 'vet_clinic', 'physio_clinic', 'diagnostic_lab', 'prop_brokerage', 'realestate'],
    sizes: [
      { key: 'small', label: 'Small shop', areaM2: 45, levelCap: 4, desc: 'A street-level shop with a window and passing trade.' },
      { key: 'medium', label: 'Medium shop', areaM2: 90, levelCap: 6, desc: 'Twice the floor: more seats, more stock, more room to serve.' },
      { key: 'large', label: 'Large shop', areaM2: 180, levelCap: 8, desc: 'A big unit on a main street. Room for a full operation.' }
    ]
  },
  {
    /* v562 - A COFFEE SELLER IS A SHOP, NOT A ROASTERY. The roastery_chain trade buys its coffee from a factory supplier and
     sells it, so it rents the shop family like any other seller. This family stays for a trade that actually roasts; no
     venture uses it yet, and it is not handed to a seller again. */
    id: 'roastery', use: 'industrial', label: 'Roastery', for: ['roastery_plant'],
    sizes: [
      { key: 'small', label: 'Small roastery', areaM2: 120, levelCap: 5, desc: 'One roaster, a bench and a store for green beans.' },
      { key: 'medium', label: 'Medium roastery', areaM2: 300, levelCap: 7, desc: 'Two roasters, packing, and a loading door.' },
      { key: 'large', label: 'Large roastery', areaM2: 800, levelCap: 10, desc: 'A plant: production lines, bulk storage, deliveries in and out.' }
    ]
  },
  {
    /* v685 - THE SAME RULE HERE. The five dual-format trades are named below with their reason; a consultancy and a
     wedding planner are practised from an office floor and never from a shop window; a print shop keeps the shop. */
    /* v842 - A PROPERTY BROKERAGE IS A STREET-FRONT SHOP, NOT A CONSULTING ROOM. Parent ruling, 6 Dec 2026, and the office
       family still listed prop_brokerage, so it opened in unit_office_room, a 30 square metre consulting room at 36,000 a
       month, described on the Places tab as the room a first practice rents. It stays in the shop family, which it was always
       in, and it is out of this one, so the only floor it can open on is a shop. */
    id: 'office', use: 'office', label: 'Office', for: ['enterprise_clinic', 'tech_founder', 'software_studio', 'saas_ai_agency', 'consulting', 'law_chambers', 'audit_tax_firm', 'realestate', 'travel_agency', 'wedding_planner', 'cyber_cafe'],
    sizes: [
      /* v624 - A FIRST PRACTICE IS ONE ROOM, NOT A FLOOR. Every office started at 60 m2, so a one-doctor clinic opening in New
         Cairo paid 72,000 a month (60 m2 at the city's sourced 1,200 a m2) against the takings one doctor brings, and the
         rent alone was more than the month took. A single consulting room is what a first practice actually rents: 30 m2 at
         the same sourced per-square-metre rent, which is the first rung of the ladder and not a discount on it. */
      { key: 'room', label: 'Consulting room', areaM2: 30, levelCap: 3, desc: 'One consulting room, a chair to wait on and a door with your name on it. What a first practice rents.' },
      { key: 'small', label: 'Small office', areaM2: 60, levelCap: 4, desc: 'A plain office floor, desks, a door and a sign.' },
      { key: 'medium', label: 'Medium office', areaM2: 150, levelCap: 6, desc: 'A whole floor: meeting rooms and a place for a team.' },
      { key: 'large', label: 'Large office', areaM2: 400, levelCap: 9, desc: 'A floor of your own with the street width to match.' }
    ]
  },
  {
    /* v699 - A LICENSED PRACTICE HAS ITS OWN FAMILY, SIZED FROM ITS LAWYERS. law_firm was in no family, so it opened in the
       shop family's smallest unit and a nine-head practice traded from 45 m2. The family is listed only in a country that has a
       sourced per-head area for the trade (PRACTICE_FLOOR, keyed by country), so a country still waiting for its own figure
       keeps the unit it opens in today rather than an imported assumption: the area below is replaced at listing time. */
    id: 'practice', use: 'office', label: 'Practice', for: ['law_firm'],
    sizes: [
      { key: 'floor', label: 'Practice floor', areaM2: 0, levelCap: 9, desc: 'The whole practice on one floor: a room per lawyer, the support around them, and a door clients walk through.' }
    ]
  },
  {
    /* v707 - A CLEANING AND GUARDING CONTRACTOR IS NOT A SHOP. enterprise_facility sat in no family, so it opened in the shop
       family's smallest unit: a three-person London office traded from a 45 m2 high-street shop at the shop median, 1,080 a
       month, and its month came out at -307. The work happens at the client's site; what the firm rents is a back office with
       a store for the equipment, which is an office rate on an office floor, not a shop window. The first rung is 30 m2, the
       same size as the office family's consulting room and priced at the same sourced per-square-metre office rent. */
    id: 'backoffice', use: 'office', label: 'Back office', for: ['enterprise_facility'],
    sizes: [
      { key: 'small', label: 'Back office', areaM2: 30, levelCap: 3, desc: 'A desk, the paperwork and a store for the equipment. The crews are out at the client site.' },
      { key: 'medium', label: 'Office and store', areaM2: 90, levelCap: 6, desc: 'Room for a supervisor, the work schedule, and the machines between jobs.' },
      { key: 'large', label: 'Depot and office', areaM2: 300, levelCap: 9, desc: 'A depot: stores, plant, and crews coming and going all day.' }
    ]
  },
  {
    id: 'yard', use: 'industrial', label: 'Yard', for: ['enterprise_construction', 'enterprise_manufacturing'],
    sizes: [
      { key: 'small', label: 'Small yard', areaM2: 180, levelCap: 4, desc: 'A workshop and a place to park the van.' },
      { key: 'medium', label: 'Medium yard', areaM2: 600, levelCap: 6, desc: 'A yard for materials, plant and more than one crew.' },
      { key: 'large', label: 'Large yard', areaM2: 1500, levelCap: 9, desc: 'A depot: stores, plant, and crews coming and going all day.' }
    ]
  },
  {
    /* THE SMALLEST TIER A BUSINESS CAN STAND IN. Every commercial unit in the catalogue was a
       shop floor: the smallest is 45 square metres, which rents for 45,765 EGP a month in Cairo
       and 25,695 in Alexandria. A counter that repairs phones does not need a shop floor, and
       until this tier existed the only premises the engine would give it cost more a month than
       the counter takes. Fifteen square metres is a third of the small shop, which is a kiosk
       with a shutter and a counter behind it, and it is priced the same way every other unit is:
       the city's own sourced rent per square metre, times the metres. */
    id: 'kiosk', use: 'shop', label: 'Kiosk', for: ['repair_counter'],
    sizes: [
      { key: 'small', label: 'Kiosk counter', areaM2: 15, levelCap: 3, desc: 'A kiosk with a shutter, a counter and a shelf: one person serving through the window.' }
    ]
  },
  {
    id: 'stall', use: 'shop', label: 'Market stall', for: ['fruit_stall', 'retail', 'shop'],
    sizes: [
      { key: 'small', label: 'Market Stall', areaM2: 6, levelCap: 2, desc: 'A pitch in the local market. Cheap, busy, and weather-dependent.' }
    ]
  },
  {
    id: 'storage', use: 'industrial', label: 'Storage', for: ['*'],
    sizes: [
      { key: 'small', label: 'Small storage', areaM2: 60, levelCap: 0, desc: 'Stock out of the shop, behind a shutter.' },
      { key: 'medium', label: 'Medium storage', areaM2: 300, levelCap: 0, desc: 'A warehouse for pallets and deliveries.' },
      { key: 'large', label: 'Large storage', areaM2: 900, levelCap: 0, desc: 'Bulk storage with a loading bay.' }
    ]
  }
];

/* v560 - HOW WIDE THE SHOP IS. Passing trade arrives along the pavement, so what a shop catches is its frontage, not
   its floor. A unit is assumed to be one and a half times as deep as it is wide, which turns an area into a width.
   Both numbers are assumptions and live here, never on a player screen. */
export const PREMISES_SHAPE = { depthRatio: 1.5, basis: 'Estimate: a shop unit is 1.5 times as deep as it is wide.' };
export const HOME_AREA = { m2: 40, basis: 'Estimate: a home kitchen trades from 40 m2 of the house.' };
export function frontageFromArea(areaM2) {
  const a = Number(areaM2);
  if (!(a > 0)) return null;
  return Math.round(Math.sqrt(a / PREMISES_SHAPE.depthRatio) * 10) / 10;
}
const AREA_BY_UNIT = { comm_shop: 45, comm_office: 60, comm_workshop: 180, comm_stall: 6 };
/* Premises the game names by label rather than by unit: a tech company's campus, a construction depot. */
const AREA_BY_LABEL = { 'company campus': 400, 'regional depot': 1500 };
/* v560 - A SAVE THAT PREDATES THE AREA. Nothing breaks: the unit id names the floor, the label names it again, and a
   rented shop with neither reads as a small shop. */
export function ensurePremisesSize(biz) {
  const p = biz && biz.premises;
  if (!p || Number(p.areaM2) > 0) return p;
  let area = AREA_BY_UNIT[String(p.unitId || '')] || AREA_BY_LABEL[String(p.label || '').toLowerCase()] || 0;
  if (!area) {
    const label = String(p.label || '').toLowerCase();
    for (const fam of UNIT_FAMILIES) for (const sz of fam.sizes) {
      if (!area && label && sz.label.toLowerCase() === label) area = sz.areaM2;
    }
  }
  if (!area && String(p.kind || 'home') === 'home') area = HOME_AREA.m2;
  if (!area && String(p.kind || '') === 'rented') area = AREA_BY_UNIT.comm_shop;
  if (area > 0) { p.areaM2 = area; p.frontageM = frontageFromArea(area); }
  return p;
}
export function premisesAreaM2(biz) {
  const p = ensurePremisesSize(biz);
  return p && Number(p.areaM2) > 0 ? Number(p.areaM2) : null;
}
export function premisesFrontageM(biz) {
  const p = ensurePremisesSize(biz);
  if (p && Number(p.frontageM) > 0) return Number(p.frontageM);
  return frontageFromArea(premisesAreaM2(biz));
}

/* v561 - A TRADE RENTS THE KIND OF PLACE ITS TRADE USES. Storage is a store, not an address: it has no shopfront and its
   level cap is 0, so a business that rented one could never grow and was standing in a shutter. It was offered to every
   type as a catch-all, which is how a clinic came to sit in a storage unit. The offer list is now the trade's own
   families, and storage is reached only by a caller that has no trade to name (a branch type or an acquisition that
   resolves its own unit id). */
/* v562 - A UNIT IS A SIZE, NOT A METAPHOR. The player read "Roasting room" and "Builders yard" as things he had chosen
   about the business rather than as the size of the floor he was renting. Every non-shop family names its sizes in
   plain words.
   v595 - AND EACH FAMILY SAYS WHAT IT IS. Every non-shop family called all three rungs "Small unit", "Medium unit" and
   "Large unit", so a software firm and a builder's yard read the same words at different floors and different rents.
   Each family now says the plain name of the floor it means: Small office, Small yard, Small roastery, Small storage,
   and the same for the medium and large rungs. The sizes, the rents, the level caps and the family rules are untouched;
   only the words on the card changed. */
/* v684 - A LADDER IS A FORMAT, NOT A FLOOR AREA (parent ruling, 5 Dec 2026). Two holes let a trade buy its way into
   another trade's premises by taking more square metres: the storage family was offered to every trade through its
   wildcard, and the stall-family trades were offered the medium and large shops as well as the pitch. A trade's ladder is
   now the sizes of the format it was modelled in, and nothing else:
   - storage comes off every trade's list. It is a store, not an address, and its level cap is 0, so a business that took
     one could never grow. It is still reached by a caller with no trade to name (a branch type, an acquisition).
   - a stall-family trade (the fruit stall, the retail trade, the bare shop) tops out at the SMALL SHOP: a pitch and a
     greengrocer's shop are the same trade at two sizes; the medium and large shops are a supermarket, which is a
     different format and a different row. */
export const UNIT_CEILING_M2 = { fruit_stall: 45, retail: 45, shop: 45, repair_counter: 15 };
/* v685 - THE LAUNCH SCREEN NAMES THE FORMAT. A trade with two formats is choosing between two ways of practising, not
   between two floor areas, so the card says which: "high-street practice" or "office floor". This is the data for that
   line; the launch screen (businessScreens.js, the screens builder's file) prints it beside the unit's name. */
const FORMAT_WORDS = { shop: 'high-street shop', practice: 'practice floor', backoffice: 'back office', stall: 'market pitch', office: 'office floor', yard: 'yard', roastery: 'roastery', storage: 'storage' };
export function unitFormatWordsFor(typeId) {
  return unitFamiliesFor(typeId).map(f => ({ family: f.id, words: FORMAT_WORDS[f.id] || f.label }));
}
export function unitFamiliesFor(typeId, country, niche) {
  const id = String(typeId || '');
  /* v754 - THE FLOOR GOES WITH THE MODEL. A household-goods floor is only offered where the shop's month is the catalogue's
     month, which needs that country's own sourced items-per-square-metre rate. A country still on the Egyptian anchor keeps the
     old shop family, because a 250 square metre lease charged at the old model's flat volume is a shop that cannot pay its rent. */
  const rateSourced = (!country || itemsPerSqmPerDayFor(country).kind !== 'unsourced') && (niche === undefined || Number(niche) === 0);
  const own = id ? UNIT_FAMILIES.filter(f => f.id !== 'storage' && f.for.includes(id) && (rateSourced || f.id !== 'household_shop')) : [];
  if (own.length > 0) {
    /* v826 - THE CEILING IS THE SHOP FORMAT'S, NOT THE BIG FORMAT'S. v684 capped a stall-family trade at the SMALL SHOP
       because the pitch and the greengrocer's shop are one trade at two sizes and the medium and large shops are a
       supermarket, a different format and a different row. That ruling was about the shop family, and applying it to the
       household-goods family left a retail trade offered a floor format with every one of its rungs clipped away - the
       family present on the ladder with no size to rent, which is why a retail launch could only ever open in 45 square
       metres. The household-goods floor is the format v750 gave this trade its own rungs for (250, 500, 750, Dollar
       General's own store size), so it keeps its sizes and the shop and stall families keep the ceiling. */
    const ceiling = Number(UNIT_CEILING_M2[id]) || 0;
    return ceiling > 0 ? own.map(f => ({ ...f, sizes: f.id === 'household_shop' ? f.sizes : f.sizes.filter(sz => Number(sz.areaM2) <= ceiling) })) : own;
  }
  /* No family of its own. A TRADE still gets one format and one only - the shop family - because a clinic or a builder
     is not a market pitch and is not a warehouse; the stall and the store were only ever offered here through the
     wildcard. A caller with NO trade to name (a branch type that resolves its own unit id, an acquisition) keeps the
     shop families plus the catch-all store, which is what every unit id the rest of the game names belongs to. */
  return id ? UNIT_FAMILIES.filter(f => f.id === 'shop')
    : UNIT_FAMILIES.filter(f => f.id === 'shop' || f.id === 'stall' || f.for.includes('*'));
}

/* Which family a saved unit id belongs to, so a business standing in the wrong kind of place can be found on load.
   Unit ids keep their legacy spellings for the small step of each family (comm_shop and friends). */
/* v766 - THE OLD NAME IS MOVED ACROSS, ONCE, AND THE FIGURE KEEPS ITS WORTH. A premises record written before the split kept its
   value in whichever currency its caller passed; the figure is converted to the unit's own country's money so the record means
   what its name now says, and the old name is deleted. Nothing of his moves: a shop whose book is already its own country's, which
   is every shop on his save, comes out with the same figure it had. */
export function migratePremisesValueNative(S) {
  let moved = 0;
  const one = (premises, fromCountry, toCountry) => {
    if (!premises || typeof premises !== 'object' || premises.valueLocal === undefined) return;
    const from = fromCountry || S.country;
    const to = premises.country || toCountry || S.country;
    if (premises.valueNative === undefined) {
      premises.valueNative = Math.round(convertCurrency(Number(premises.valueLocal) || 0, from, to, S.year));
    }
    delete premises.valueLocal;
    moved += 1;
  };
  const businesses = [];
  try {
    for (const b of (S.career?.businesses || [])) if (b) businesses.push(b);
    if (S.career?.business) businesses.push(S.career.business);
  } catch (_) { /* a save with no career has nothing to move */ }
  for (const biz of businesses) {
    try { one(biz.premises, biz.figuresCurrency || biz.country, biz.country); } catch (_) {}
    try { for (const br of (biz.branches || [])) one(br && br.premises, (br && (br.figuresCurrency || br.country)) || biz.figuresCurrency || biz.country, (br && br.country) || biz.country); } catch (_) {}
  }
  for (const l of (S.career?.forSaleListings || [])) {
    try { one(l && l.premises, (l && (l.figuresCurrency || l.country)), l && l.country); } catch (_) {}
  }
  return moved;
}
export function familyOfUnitId(unitId) {
  const id = String(unitId || '');
  if (!id) return null;
  const LEGACY = { comm_shop: 'shop', comm_office: 'office', comm_workshop: 'yard', comm_stall: 'stall' };
  if (LEGACY[id]) return LEGACY[id];
  const m = /^unit_([a-z]+)_[a-z]+$/.exec(id);
  if (m && UNIT_FAMILIES.some(f => f.id === m[1])) return m[1];
  if (id.startsWith('dev:')) return 'shop';
  return null;
}

/* May this trade trade from this unit? A store never holds a business. */
export function premisesFamilyAllowed(typeId, unitId) {
  const family = familyOfUnitId(unitId);
  if (!family) return true; /* an owned property or an unknown id is judged elsewhere */
  if (family === 'storage') return false;
  return unitFamiliesFor(typeId).some(f => f.id === family);
}

/* The city's own commercial rent per square metre a month, and where the figure comes from. Null when nothing is
   sourced for this city and use, which the caller turns into the old USD baseline rather than a guess. */
const USE_WORD = { shop: 'shop', office: 'office', industrial: 'industrial space' };

export function commercialRentPerSqm(S, city, countryId, use) {
  /* The market sheet keys Cairo's commercial stock by its district name, so a business trading in "Cairo" reads the
     Cairo sheet rather than falling through to the USD baseline. */
  /* A Cairo shop reads Cairo's own row, never New Cairo's median. The alias remains only for uses Cairo's
     sheet does not carry, where the card's basis string names the New Cairo source it came from. */
  const CITY_SHEET_ALIAS = use === 'shop' ? {} : { cairo: 'new_cairo' };
  /* A DISTRICT IS PRICED AS ITS CITY. The launch card prices "Cairo" and finds the Cairo sheet; the move panel prices the
     district the shop moves to, and "Nasr City" is not a sheet key, so the same 45 m2 shop came out at 24,000 there (a USD
     baseline) and 57,870 here (the Cairo sheet). One table, both screens: a district with no row of its own is read as the
     city it sits in. */
  const raw = String(city || '').toLowerCase().trim();
  let key = CITY_SHEET_ALIAS[raw] || city;
  if (!commercialFor(countryId, key, use)) {
    const asCity = cityForDistrict(city, countryId, S.year);
    if (asCity) key = CITY_SHEET_ALIAS[String(asCity).toLowerCase().trim()] || asCity;
  }
  /* THE SHEET IS 2026 MONEY AND THE GAME IS NOT. The commercial sheet holds one set of asking rents, dated 2026, and it is
     read in every era as-is; a 1997 shop was therefore quoted a 2026 rent, 18 times the wages and the takings on the same
     card. Every other property figure in the game (buildCostFor, the sale figures) is moved to the era by eraFactor, so the
     rent is moved the same way and the two ends of one card are finally in the same money. */
  const era = eraFactor(countryId, S.year);
  const row = commercialFor(countryId, key, use);
  /* v706 - THE CARD SAYS WHICH KIND OF RENT IT IS. commercialFor answers from the city row, then from the country's
     national row; a player renting in Edinburgh or Istanbul on a national figure must read that it is a national figure
     and not a city rate (parent's ruling, 5 Dec 2026), so the row's own coverage travels with the rate. */
  if (row && Number(row.rentPerSqm) > 0) return { perSqm: Math.max(1, Math.round(row.rentPerSqm * era)), basis: row.basis || 'asking', source: row.source || '', national: !!row.national };
  /* v703 - THE SANAD BRANCH IS GONE: the figure it held in code is a row in the Egyptian sheet now, for each of the three
     cities, at the same number this branch produced. A rent that only exists in a branch is a rent no table shows, which is
     how a country ends up looking like it has no industrial row at all. */
  return null;
}

/* v579 - THE RENT IS THE STREET'S. The desk priced every Cairo district the same unit at 1,320 EGP while the takings it
   printed ranged from 21,622 in Maadi to 172,584 in Nasr City: the best street cost what the worst street cost, so the
   district choice was free and the printed gain was a fiction. Rent is now the city's sourced per-sqm rate for a street of
   the city's MEDIAN passing trade, moved by the district's own share of it. The share is the district's census population
   over the city's median district population, which is the same figure that sets the passing trade on every other screen,
   so footfall and rent move together by construction and nothing is invented per district. */
/* v662 - A SMALL SHOP'S RENT IS ITS OWN DISTRICT'S SOURCED ROW. The premises desk priced every Cairo district off one city
   sheet figure (643 per m2), so a side-street shop in Maadi cost what a prime unit in Nasr City cost, and the district the
   player chose did not change the rent at all. The sheet that does carry districts is RETAIL_RENT_ROWS: Ejarat.com index
   rows, asking, dated 2026-11-21 to 2026-12-01, one per district where a district has one. A district with a row is priced
   on that row, moved to the era; the row's band is the street, so a side-street unit reads the low end and a prime frontage
   reads the high end (the frontage factor v655 already carries). A district with no row is priced on the city's own figure
   and the unit carries rentDistrictFallback so the card can say whose number it is. */
const normPlace = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export function districtRentRowFor(district, use = 'shop', cityId = null, countryId = null) {
  const want = normPlace(district);
  if (!want || use !== 'shop') return null;
  /* v853 - A ROW FROM ANOTHER CITY IS NOT THIS STREET'S RENT. Parent ruling, 7 Dec 2026. The lookup took a district NAME and no
     city, and one of its four tests is a single-word token match against the row's whole place string, so a district the table
     does not carry could be priced off a row that belongs somewhere else - the route by which an unpriced Cairo district read
     the Alexandria pair at 459 a square metre. The district must now be one of THIS city's districts before any row is used:
     a shop in Cairo may only read a Cairo street, and a name the city does not have falls through to the city's own rate with
     rentDistrictFallback set, which the card says in words. */
  if (cityId) {
    const mine = (districtsForCity(cityId, countryId || undefined) || []).map(d => normPlace(d));
    if (!mine.includes(want)) return null;
  }
  const rows = (RETAIL_RENT_ROWS || []).filter(r => /m2/i.test(String(r.unit || '')) && Number(r.low) > 0);
  return rows.find(r => normPlace(r.district) === want || normPlace(r.place).split(' ').slice(-2).join(' ') === want || normPlace(r.place) === want
    || normPlace(r.place).split(' ').includes(want)) || null;
}

/* v760 - THE DISTRICT RENT GRADIENT IS WITHDRAWN, AND THIS FUNCTION NOW SAYS WHY.
   It used to price a district by its own population against the city's median population, which is not a rent and was never
   claimed to be one: it made Downtown Cairo 0.08 of the city rate (103 EGP a square metre a month, when Savills Egypt measured
   1,092 in Downtown itself in May 2024) and Ameriya 5.62 (7,223 a square metre for a working district). Fifteen districts priced
   by how many people sleep in them, ranking the city inside out.
   TWO ROUTES PUT A CAIRO SHOP AT 1,100 TO 1,300 EGP A SQUARE METRE A MONTH. Savills Egypt, May 2024: West Cairo 1,068, East
   Cairo 1,239, Downtown Cairo 1,092 - so Downtown is within a tenth of the city average, not a tenth of it. Truhaus's 235 New
   Cairo shop adverts, 19 November 2026, median asking 1,286, which is the city rate the game already carries and which sits inside
   the consultancy's range once two years of inflation are allowed for.
   NEITHER ROUTE GIVES A PER-DISTRICT GRADIENT. Savills splits Cairo three ways (West, East, Downtown) and JLL's Q3 2026 Cairo
   retail report publishes year-on-year changes and no absolute rents. So every Egyptian shop pays the city rate, the unit row says
   the gradient is not published, and the district still decides how much a shop can SELL - which is the cap in districtCap.js and
   is sourced. An honest single rate beats fifteen indices that rank the city inside out.
   https://dailynewsegypt.com/2024/05/22/rents-rise-by-24-east-cairo-at-forefront-of-demand-savills-egypt/ */
export function districtRentIndex(city, countryId, district) {
  return 1;
}

/* v760 - A LEASE PRICED BY THE WITHDRAWN INDEX IS RE-PRICED ONCE, IN THE OPEN. Leaving it would leave his shop paying a phantom
   rent no new shop can be charged, for the rest of the save. Silent would be wrong too, so each re-priced lease writes its own
   journal line with the old rent, the new rent and the reason. Runs once per save (S.migrations.v760EgyptDistrictRent). */
export function migrateEgyptDistrictRentV760(S) {
  if (!S) return 0;
  /* businesses live under the career in this save format */
  const list = (S.career && Array.isArray(S.career.businesses)) ? S.career.businesses : (Array.isArray(S.businesses) ? S.businesses : null);
  if (!list) return 0;
  S.migrations = S.migrations || {};
  if (S.migrations.v760EgyptDistrictRent) return 0;
  S.migrations.v760EgyptDistrictRent = true;
  let moved = 0;
  for (const b of list) {
    const p = b && b.premises;
    if (!p || String(p.kind || 'home') !== 'rented') continue;
    const country = b.figuresCurrency || b.country || S.country;
    if (String(country).toLowerCase() !== 'egy') continue;
    const area = Number(p.areaM2) || 0;
    if (!(area > 0)) continue;
    /* ONLY A LEASE THE POPULATION INDEX PRICED MOVES. A district with its own sourced rent row (Nasr City and Maadi carry
       ejarat.com price indices) was never priced by the withdrawn index and keeps the rent it signed. */
    if (Number(p.rentIndex ?? 1) === 1) continue;
    const units = listCommercialPremises(S, p.city || S.city, country, country,
      { typeId: b.typeId, country, enterprise: b.enterprise ? { niche: b.enterprise.niche } : null }, null) || [];
    const u = units.find(x => x.unitId === p.unitId) || units.find(x => Number(x.areaM2) === area);
    const perSqm = u ? Number(u.rentPerSqm) : 0;
    if (!(perSqm > 0)) continue;
    const before = Number(p.monthlyRentLocal) || 0;
    const after = Math.max(1, Math.round(perSqm * area));
    p.rentIndex = 1;
    if (Math.abs(after - before) < 1) continue;
    p.monthlyRentLocal = after;
    moved += 1;
    recordJournal(S, `${b.name}: rent re-priced from ${formatMoney(before, country)} to ${formatMoney(after, country)} a month. The district rent index that priced the old figure has been withdrawn: it set rent by how many people live in a district, and the two published routes for Cairo (Savills Egypt, May 2024, and the Truhaus advert median, November 2026) both put a shop at 1,100 to 1,300 EGP a square metre, with Downtown within a tenth of the city average. Every Egyptian shop now pays the city rate; the district decides what a shop can sell, not what its floor costs.`, 'money');
  }
  return moved;
}

/* v865 - THE STREET A UNIT STANDS ON, IN ONE PLACE. A rented unit names its street as rentDistrict; a unit in the player's own
   building names it as district (and that district is why it cannot be moved). Readers asked one field or the other, and the
   launch card's default street asked .district of a rented unit, got nothing, and priced the catalogue's default unit while the
   month settled on the unit's own street. Every reader goes through this now. A unit listed with no street returns null, and a
   caller that needs a street resolves one from the street table rather than treating null as an answer. */
export function unitStreet(unit) {
  if (!unit) return null;
  return unit.rentDistrict || unit.district || null;
}
export function listCommercialPremises(S, cityId, countryId=S.country, figuresCurrency=S.country, forBiz=null, district=null) {
  const city = cityId || S.city;
  const ownRentRow = districtRentRowFor(district, 'shop', city, countryId);
  const streetIndex = ownRentRow ? 1 : districtRentIndex(city, countryId, district);
  /* v556 — the ladder, for this business's own trade, at this city's own rent. */
  const families = forBiz ? unitFamiliesFor(forBiz.typeId, forBiz.country, forBiz.enterprise ? forBiz.enterprise.niche : undefined) : UNIT_FAMILIES.filter(f => f.id === 'shop');
  /* v699 - A LICENSED PRACTICE GETS ITS OWN OFFICE FLOOR WITHOUT MOVING ANY OTHER COUNTRY'S PRACTICE. The office family is
     added here only for a country that has a sourced per-lawyer area for this trade (PRACTICE_FLOOR), so a country still
     waiting for its own figure keeps the unit it opens in today instead of an imported assumption. */
  const practiceFloor = forBiz ? (PRACTICE_FLOOR[countryId] || {})[String(forBiz.typeId || '')] || null : null;
  /* A country with no sourced per-head area for the practice keeps the unit it opens in today: the practice family is not
     offered there, and a trade whose only family was the practice one falls back to the shop rung rather than to no unit. */
  const offeredBase = practiceFloor ? families : families.filter(f => f.id !== 'practice');
  const offered = offeredBase.length ? offeredBase : UNIT_FAMILIES.filter(f => f.id === 'shop');
  const units = [];
  for (const fam of offered) {
    /* v481 - A SHOP IN A COUNTRY WITH NO COMMERCIAL SHEET READS THE SOURCED SHOP ROW, NOT A USD BASELINE.
       COMMERCIAL_MARKET carries Egypt and no UK sheet at all, so a new Manchester or Edinburgh shop fell through to
       300 USD a month over 45 m2 - 6.67 USD a square metre, converted and era-scaled - and the desk quoted 315 for a
       45 m2 unit in both cities. Its own rentBasis string said what it was: "a USD baseline for this unit kind, no
       per-sqm source for this city". The sourced row exists and the property screens already read it: shopRentFor
       gives Manchester 18.07 and Edinburgh 16.75 GBP a square metre a month, the median asking rent on 153 and 22
       Boxpod listings dated December 2026. So a shop now reads that row, moved to the era the same way every other
       property figure is. Egypt is untouched: its sheet answers first, and this only fills a hole that had no source.
       The rate is kept to the penny rather than rounded to a whole pound a square metre, because the desk rounds the
       rate first and then multiplies by the area: rounding 9.13 to 9 would quote 405 for a 45 m2 unit where the row
       says 411, and the understatement would grow with the unit.
       A signed lease keeps the rent it was signed at (v675), so nothing a player already holds moves. */
    const sheetRate = ownRentRow && fam.use === 'shop' ? null : commercialRentPerSqm(S, city, countryId, fam.use);
    /* v691 - the sourced city shop row is read for the shop family whether or not the country's sheet has a rate: the sheet
       gave the shop and the pitch one number, which is why a shop paid a pitch's rate per square metre. */
    const shopRowFor = fam.use === 'shop' && !ownRentRow ? shopRentFor(district || city, countryId) : null;
    /* A ROW FROM ANOTHER COUNTRY IS NOT A PRICE. A business with no city of its own reads the player's city here, so
       without this guard a UK shop would take Cairo's shop rent. */
    const marketShopRow = shopRowFor && shopRowFor.country === countryId ? shopRowFor : null;
    /* v691 RULING (parent, 5 Dec 2026): A SHOP PAYS A SHOP'S OWN RATE PER SQUARE METRE; A MARKET PITCH PAYS A PITCH FEE.
       Egypt's commercial sheet gave the shop family and the stall family one rate, 881 a square metre, so a 45 m2 shop paid
       the pitch's rate for a pitch's worth of space (39,645 a month) and the sourced city shop rate - Cairo 1,017 a square
       metre, ejarat.com price index, 21 Nov 2026 - was never read because the sheet answered first. The shop family now reads
       the sourced shop row for the city it is in, and the stall family keeps the sheet, which is what a pitch fee is.
       A rent is a contract with a term: this prices NEW leases and renewals, and a tenancy already signed keeps the rent it
       was signed at (v675), which is why nothing a player already holds moves. */
    const shopFamilyOwnRate = fam.id === 'shop' && marketShopRow && Number(marketShopRow.perSqmMonth) > 0;
    const rate = ownRentRow && fam.use === 'shop'
      ? { perSqm: Math.max(1, Math.round(Number(ownRentRow.low) * eraFactor(countryId, S.year))), basis: ownRentRow.priceType || 'asking', source: ownRentRow.source || '', low: Math.round(Number(ownRentRow.low) * eraFactor(countryId, S.year)), high: Math.round(Number(ownRentRow.high || ownRentRow.low) * eraFactor(countryId, S.year)) }
      : ((marketShopRow && Number(marketShopRow.perSqmMonth) > 0 && (fam.id === 'shop' || !sheetRate))
          ? { perSqm: Math.max(1, Math.round(Number(marketShopRow.perSqmMonth) * eraFactor(countryId, S.year) * 100) / 100), basis: marketShopRow.basis || 'asking', source: marketShopRow.source || '', place: marketShopRow.place || '' }
          : sheetRate);
    /* v706 - a rate that came off the country's national row is labelled as national on the unit, and a rate that came off
       a city row (the sheet's own city rows, the Boxpod city medians) is not. The label travels onto the signed lease, so the
       Places tab reads the same words the launch card did. */
    const nationalRate = !!(rate && rate.national);
    const fallback = { shop: 300 / 45, office: 450 / 60, industrial: 650 / 180 }[fam.use] || 300 / 45;
    /* v699 - A LICENSED PRACTICE'S FLOOR COMES FROM ITS LAWYERS. The office family's fixed rungs stop at 400 m2 and its first
       rung is a 30 m2 consulting room, so a practice would have opened in one room or in a shop; the unit below is the whole
       practice's floor, sized from PRACTICE_FLOOR and priced at the same sourced per-square-metre office rate as any office. */
    const sizes = fam.id === 'practice' && practiceFloor
      ? fam.sizes.map(sz => ({ ...sz, areaM2: practiceFloor.lawyers * practiceFloor.m2PerLawyer }))
      : fam.sizes;
    for (const sz of sizes) {
      /* v718 - A CONTRACTOR'S BACK OFFICE IS A SECONDARY INDUSTRIAL UNIT, NOT A PRIME OFFICE. Where the city has a sourced
         back-office row it is the rate, and the unit says so in its own basis and source. */
      const backRow = fam.id === 'backoffice' ? facilityBackOfficeRent(countryId, city) : null;
      /* v840 - THE RENT DOES NOT MOVE. Parent ruling, 7 Dec 2026: the 1,600 a square metre a month a press report quotes for
         Greater Cairo is a consultancy average, and the parent's own verified Cairo retail advert file says 610 for a Nasr City
         unit, which is what this table already charges. A listing-by-listing file that was verified beats an average nobody
         read, so every floor, 45 through 750, keeps the measured advert rent it pays today and the DOOR is derived from it
         (ventureCatalog SHOP_SALES_PER_M2_MONTH_V840: 610 / 0.08 = 7,625 a square metre a month). */
      const perSqm = backRow ? Math.max(1, Math.round(backRow.perSqmMonth * eraFactor(countryId, S.year)))
        : rate ? rate.perSqm : Math.round(convertCurrency(fallback * rentMultFor(countryId), 'usa', countryId, S.year) * eraFactor(countryId, S.year));
      /* the unit's area at the city rate, moved by the street it stands on */
      const rentLocal = Math.max(1, Math.round(perSqm * sz.areaM2 * streetIndex));
      /* The small step of each family keeps the old unit id, so a branch type, an acquisition and a saved premises
         that name comm_shop, comm_office, comm_workshop or comm_stall still resolve. */
      const LEGACY_ID = { 'shop:small': 'comm_shop', 'office:small': 'comm_office', 'yard:small': 'comm_workshop', 'stall:small': 'comm_stall' };
      units.push({
        unitId: LEGACY_ID[`${fam.id}:${sz.key}`] || `unit_${fam.id}_${sz.key}`,
        kind: 'rented',
        typeKind: fam.use,
        family: fam.id,
        sizeKey: sz.key,
        city,
        label: nationalRate ? `${sz.label}, national average rent` : sz.label,
        rentCoverage: nationalRate ? 'national' : 'city',
        areaM2: sz.areaM2,
        levelCap: sz.levelCap,
        rentPerSqm: perSqm,
        rentIndex: Math.round(streetIndex * 100) / 100,
        rentDistrict: district || null,
        /* v730 - THE BASELINE SAYS IT IS A BASELINE, IN THE FIRST WORD, AND CARRIES NO PLACE NAME THAT COULD BE MISTAKEN FOR A SOURCE.
   A city with no published per-square-metre rent (Frankfurt and Stuttgart for shops, and the office and industrial uses of
   several cities) keeps the USD figure it always had, and a shop may still open there: failing closed on a whole city removes
   content the player can use, and a rent that says on the card it is an estimate is not the same as a number that looks real.
   What the label must never do is read as though a survey produced it, so it opens with BASELINE ESTIMATE and names no city. */
/* v738 - THE FALLBACK SPEAKS. Parent ruling, 6 Dec 2026: the fault was never that a baseline exists, it was that it was
       silent. Fourteen countries have no sourced rent for some use, and a player there is better served by a playable number
       that says what it is than by a locked door. So the row keeps the converted baseline and its basis names the country,
       the use, and what would replace it. Nothing here pretends to be a survey. */
       rentBasis: (backRow ? `${backRow.source} — ${backRow.basis}` : (rate && rate.basis !== 'modelled' ? rate.source : `BASELINE ESTIMATE: ${countryNameInSentence(countryId)} has no sourced ${USE_WORD[fam.use] || fam.use} rent per square metre, so this figure is an estimate from its own standard home rent and it is not a survey. A published asking rent per square metre for ${USE_WORD[fam.use] || fam.use} in ${countryNameInSentence(countryId)} is what would replace it.`) + ((backRow || (rate && rate.basis !== 'modelled')) && eraFactor(countryId, S.year) !== 1 ? '. The source figure is a 2026 asking rent, scaled to this year by the general price index' : '')),
       /* Country gaps: a modelled national commercial row is not sourced,
          however playable; only a sourced row sets this flag. */
       rentSourced: !!(backRow || (rate && rate.basis !== 'modelled')),
        rentDistrictFallback: fam.use === 'shop' ? !ownRentRow : undefined,
        rentDistrictRow: ownRentRow ? { place: ownRentRow.place, low: rate.low, high: rate.high, date: ownRentRow.date, source: ownRentRow.source } : undefined,
        monthlyRentLocal: Math.round(convertCurrency(rentLocal, countryId, figuresCurrency, S.year)),
        /* v766 - A UNIT'S VALUE IS IN ITS OWN CITY'S MONEY (parent ruling, 6 Dec 2026). It was converted to whichever currency the
           caller passed, so the same field held GBP on a Manchester shop and EGP on an Alexandria one. The unit now carries its own
           city's money and the reader converts to the business's book. */
        valueNative: Math.round(rentLocal * 180),
        conditionPct: 90,
        desc: sz.desc,
        locked: false, /* the rent is the gate: a bigger unit costs more every month */
      });
    }
  }
  for (const pr of (S.housing.properties || [])) {
    if (pr.country !== countryId) continue;
    /* An owned property houses a business only in its own city. */
    if (cityId && pr.city && pr.city !== cityId) continue;
    units.push({
      unitId: `prop:${pr.id}`,
      kind: 'owned',
      typeKind: 'property',
      city: pr.city || S.city,
      label: `${pr.name} (owned)`,
      areaM2: pr.areaM2 || null,
      monthlyRentLocal: 0,
      valueNative: Math.round(convertCurrency(Number(pr.valueInPlayerMoney ?? pr.valueInPlayerMoney ?? 0), S.country, countryId, S.year)),
      conditionPct: Number(pr.conditionPct ?? 100),
      desc: 'A property you already own. No rent, and its condition is the shop’s condition.',
      propId: pr.id,
    });
  }
  /* v516 the player's own shop floors from his own buildings. A floor that is let, sold, run as a supermarket, or already
     holding another business is not offered. */
  for (const u of ((S.propertyDev && S.propertyDev.units) || [])) {
    if (u.kind !== 'shop' || u.sold || u.rented || u.businessId) continue;
    if ((u.country || S.country) !== countryId) continue;
    const holder = unitHeldBy(S, u);
    if (holder && !(forBiz && holder.id === forBiz.id)) continue;
    if (cityId && u.city && u.city !== cityId) continue;
    const letRent = unitRentNow(S, u);
    units.push({
      unitId: `dev:${u.id}`,
      kind: 'owned',
      typeKind: 'devunit',
      city: u.city || S.city,
      label: `${u.projectName || 'Your building'} ${u.number} (your building)`,
      areaM2: u.sizeSqm || null,
      monthlyRentLocal: 0,
      valueNative: Math.round(unitSaleNow(S, u) || 0),
      conditionPct: Number(u.conditionPct ?? 90),
      district: unitDistrict(S, u),
      desc: letRent > 0 ? `A shop floor in a building you built. No rent. It could be let for ${formatMoney(letRent, u.country || S.country)} a month, which you give up while the shop is in it.` : 'A shop floor in a building you built. No rent.',
      devUnitId: u.id,
    });
  }
  return units;
}

/* --------------------------------------------------------------------------
   Actions — each returns { ok, msg } like every other game action.
   -------------------------------------------------------------------------- */

/* Rent a commercial unit (or move the business into an owned property).
   The first month's rent is charged now, in full, through the ledger —
   that is the same figure the P&L will charge every month after, because
   both read premises.monthlyRentLocal. A switch ends the old lease with
   no refund; the player is told that before it happens (the message
   names the rent). */
/* v532 — A MOVE IS A DECISION, SO IT IS SHOWN BEFORE IT IS TAKEN. A shop that has traded keeps its customers where they are:
   moving it changes its rent and, for a cafe, the district's revenue ceiling. Both numbers, and the monthly profit the shop
   would make on the new premises at its current trade, are returned here so the screen can show them before the tap. The
   engine refuses a move without opts.confirmedMove, so no path can move a shop the player did not agree to move. */
export function businessMovePreview(S, biz, unitId, districtPick = null) {
  if (!biz) return { ok: false, msg: 'No business to move.' };
  const book = biz.figuresCurrency || biz.country || S.country;
  /* v869 - THE UNIT IS LISTED FOR THE STREET HE PICKED, NOT THE ONE HE IS STANDING ON. This listed it for the current
     premises' district, so once v868 gave every launch a default street the move was silently priced on the street he was
     leaving: the unit came back carrying that street, unitStreet() returned it, and the panel believed a district had been
     chosen. A unit with no street picked is listed with none, which is the state the panel asks him to resolve. */
  const unit = listCommercialPremises(S, biz.city, biz.country||S.country, book, biz, districtPick || null).find((u) => u.unitId === unitId);
  if (!unit) return { ok: false, msg: 'That unit is not available here.' };
  const cur = biz.premises || null;
  const curRent = cur && cur.kind === 'rented' ? Math.round(Number(cur.monthlyRentLocal) || 0) : 0;
  const newRent = unit.kind === 'rented' ? Math.round(Number(unit.monthlyRentLocal) || 0) : 0;
  const last = biz.lastPL || null;
  /* v572 - THE MOVE IS THE DOOR, NOT THE RENT. The old preview held the takings still and only moved the rent, so a move from a
     home door to a street door was promised as a loss and a move to a worse door was promised as free. Both sides are now
     priced from the same door function the lease card uses, at what this shop takes a visit in its own settled month, and the
     month after is takings less the rent and the payroll he already pays. */
  /* v631 - THE PANEL PRICED A MONTH ONLY A STREET SHOP HAS. A cafe's settled month carries a chain (visits a day, items a
     visit); a roastery's, a tech firm's and a builder's carry revenue and wages and no chain at all. The old gate asked for
     the chain, so `settled` was false for every one of those, every district row priced at zero, and the row list then
     filtered the zeroes out: no picker, no gate on the button, and "last month here" and the payroll both reading zero for
     a shop that took 33,751. Two questions, asked separately now: did a month settle at all (it can be priced from its own
     revenue), and does that month carry a door chain (only then is a visit's spend knowable). */
  const hadMonth = !!(last && Number(last.revenue) > 0);
  const chainKnown = !!(last && Array.isArray(last.items) && last.chain && Number(last.chain.visitsDay) > 0);
  const perVisit = chainKnown ? Number(last.revenue) / (Math.round(Number(last.chain.visitsDay)) * 30.4) : 0;
  const itemsPerVisit = chainKnown ? last.items.reduce((n, i) => n + (Number(i.units) || 0), 0) / (Math.round(Number(last.chain.visitsDay)) * 30.4) : 0;
  /* ONE PAYROLL, THE ONE THE MONTH CHARGED: the same helper the business screen reads, so a wage change cannot print two
     numbers on two screens (v618 on that screen, and this panel read staffWages, a field the settlement never writes). */
  const payBases = payrollBases(S, biz);
  const payroll = payBases.settled ? payBases.settled.total : payBases.roster.total;
  /* A door with no settled spend a visit is still priced, by the venture's own ticket, the same way the lease card prices
     a shop that has not opened yet. Nothing here invents a figure: it is the same row, priced from the chain's ticket. */
  const ticketLocal = shopTicketLocal(S, { typeId: biz.typeId, city: biz.city || S.city, country: biz.country || S.country, figuresCurrency: book, catalog: biz.catalog });
  /* v656 - a shop sized to the anchor reads the same level in the rows it would trade at there: its heads, at the price a visit spends. */
  const doorAnchor = biz.demandAnchorV656 === true
    ? anchoredDoor({ anchorMonthlyRevenue: anchoredShopMonthlyDemand(biz.country || S.country, S.year, biz.typeId, biz.premises?.areaM2),
        avgItemPrice: itemsPerVisit > 0 ? perVisit / itemsPerVisit : ticketLocal, country: biz.country || S.country })
    : null;
  const doorArgs = { typeId: biz.typeId, city: biz.city, country: biz.country || S.country, perVisitLocal: perVisit, itemsPerVisit, ticketLocal: chainKnown ? 0 : ticketLocal, anchor: doorAnchor };
  /* v572 - ONE FLOW. The unit sets the rent, the district sets the door, and both come from the same rows the lease card
     prints. A unit with no district of its own takes the one he picks on this panel, so the preview and the card cannot
     give two answers for the same decision. */
  /* v869 - THE STREET THE MOVE IS HEADED TO IS NOT THE STREET HE IS ON. This fell back to the current premises' district, so
     once v868 resolved a default street for every launch the panel believed a district had been picked the moment the shop
     had one of its own: the confirm button came up live and "Pick the district above to move." vanished, on a move nobody had
     chosen a street for. Two questions, two reads: the destination is the unit's own street or the one he picked on this
     panel, and where he trades now is neither. Nothing is priced for a street he has not chosen - a figure behind a button he
     cannot press is not a price. */
  const district = unitStreet(unit) || districtPick || null;
  const therePremises = { kind: unit.typeKind === 'office' ? 'office' : 'shop', district, city: biz.city || S.city || null };
  /* NOW is the month that settled, not a chain rebuilt from scratch: his shop took 18,583 through 103 visits a day, and a
     fresh chain without his decisions would say 27 visits and 4,871. THERE is the district's own row from the lease card, or
     the plain street door when the unit carries no district. */
  const nowDoor = { visitsDay: chainKnown ? Math.round(Number(last.chain.visitsDay)) : 0, takingsMonth: hadMonth ? Math.round(Number(last.revenue)) : 0 };
  const thereRow = district
    ? districtDoorTable(S, doorArgs).find(r => r && r.district === district)
    : null;
  /* no district, or a city the census does not map: the city's own door, priced at the ticket when no settled spend a
     visit exists. doorTakingsFor returns zero takings without one, which is a figure the save does not hold. */
  const cityDoor = doorTakingsFor(S, { typeId: biz.typeId, city: biz.city, country: biz.country || S.country, premises: therePremises, perVisitLocal: perVisit, itemsPerVisit, anchor: doorAnchor });
  const ticketTakings = Math.round((Number(cityDoor.visitsDay) || 0) * DAYS_PER_MONTH * (Number(cityDoor.itemsPerVisit) || 0));
  const thereDoor = thereRow
    ? { visitsDay: Math.round(Number(thereRow.visitsDay) || 0), takingsMonth: Math.round(Number(thereRow.paidMonth) || 0) }
    : { visitsDay: Math.round(Number(cityDoor.visitsDay) || 0), takingsMonth: chainKnown ? Math.round(Number(cityDoor.takingsMonth) || 0) : ticketTakings };
  /* the same rows the lease card prints: the district's own passing trade at his spend a visit, the unit's rent, his payroll */
  const districtRows = (() => {
    let rows = [];
    try { rows = districtDoorTable(S, doorArgs) || []; } catch (e) { rows = []; }
    /* v579 - each row at its own street's rent, the same index the lease card uses */
    return rows.filter(r => r && r.district && !DISTRICTS_NOT_ON_CARD.includes(r.district) && (Number(r.paidMonth) || 0) > 0).map(r => {
      const rowRent = Math.round(newRent * districtRentIndex(biz.city || S.city, biz.country || S.country, r.district));
      return { district: r.district, takings: Math.round(Number(r.paidMonth) || 0), visits: Math.round(Number(r.visitsDay) || 0), rent: rowRent, payroll, after: Math.round(Number(r.paidMonth) || 0) - rowRent - payroll };
    });
  })();
  /* v572 - WHAT THE DOOR NEEDS ON THE SHELF. The preview can promise a district's takings while the shelf he carries is
     weeks of his old trade, and then the first month there sells out and the month reads far under the card. The two
     numbers sit side by side so the shortfall is his to see before he signs, not after. */
  const shelfHeld = Object.keys(biz.shelf || {}).reduce((n, k) => n + (Number(biz.shelf[k]) || 0), 0);
  const stockNeeded = chainKnown && itemsPerVisit > 0 ? Math.round(thereDoor.visitsDay * itemsPerVisit * 30.4) : 0;
  const stockWeeks = chainKnown && itemsPerVisit > 0 && nowDoor.visitsDay > 0 ? Math.round(shelfHeld / (nowDoor.visitsDay * itemsPerVisit * 7) * 10) / 10 : 0;
  const curAfter = hadMonth ? nowDoor.takingsMonth - curRent - payroll : null;
  const newAfter = hadMonth ? thereDoor.takingsMonth - newRent - payroll : null;
  /* v841 - THE RENT HE IS LEAVING IS NOT THE RENT HE IS TAKING ON. With no district picked the panel printed "Here, after the
     rent and the payroll: 576,094" and nothing else, so the only month on the question of moving was the month he already has:
     he read 576,094 as what the move keeps him, where the new rent alone turns it into a loss. This is that same month on
     today's takings with the rent there, so the panel can say both before the door is priced. */
  const hereAtNewRent = hadMonth ? nowDoor.takingsMonth - newRent - payroll : null;
  /* the district's room for this trade, when the model has one: a roastery has none, and the preview says so in words
     rather than printing the zero the code returns when it declines to answer */
  const d = shopDemand({ typeId: biz.typeId, district, year: S.year, country: biz.country || S.country });
  const ceilingKnown = !!(d && d.ok);
  const newCeil = ceilingKnown ? Math.round(d.ceilingMonthly / Math.max(1, sameDistrictShops(S, biz))) : null;
  const lastCeil = last && last.districtCeiling ? Math.round(Number(last.districtCeiling.ceiling) || 0) : 0;
  const cityName = biz.city || S.city || null;
  const cityCountry = biz.country || S.country;
  const cityHasDistricts = !!cityName && Object.keys(DISTRICT_CENSUS).some((dd) => { try { return cityForDistrict(dd, cityCountry) === cityName; } catch (e) { return false; } });
  return {
    ok: true, unit, book, curLabel: cur ? cur.label : 'no place yet', curRent, newRent, district,
    takingsNow: nowDoor.takingsMonth, takingsThere: thereDoor.takingsMonth, needsDistrict: !district,
    visitsNow: nowDoor.visitsDay, visitsThere: thereDoor.visitsDay,
    payroll, curAfter, newAfter, hereAtNewRent, perVisit,
    ceilingKnown, curCeil: lastCeil, newCeil,
    /* the month it is fitted out trades nothing: the same number the door says it would take, lost once. A business coming
       out of home opens its first shopfront and trades from it, so it loses nothing (v624). */
    fittedOut: !(!cur || String(cur.kind || 'home') === 'home'),
    /* v844 - WHAT THE SHUT DAYS COST, in days and in money, so the confirm dialog can say it before he signs */
    fittedOutDays: (!cur || String(cur.kind || 'home') === 'home') ? 0
      : ((cur.district && district && String(cur.district) === String(district)) ? MOVE_FITOUT_DAYS_SAME_STREET : MOVE_FITOUT_DAYS_OTHER_STREET),
    fittedOutCost: (!cur || String(cur.kind || 'home') === 'home') ? 0
      : Math.round(thereDoor.takingsMonth * (((cur.district && district && String(cur.district) === String(district)) ? MOVE_FITOUT_DAYS_SAME_STREET : MOVE_FITOUT_DAYS_OTHER_STREET) / 30.4)),
    /* v844 - AND WHAT THE SHELF FOR THE NEW FLOOR COSTS, against the stock he already carries */
    shelfResize: (() => { try { return resizeShelfForFloor(S, biz, unit.areaM2, district, {}); } catch (_e) { return null; } })(),
    sameDistrict: !!(cur && district && cur.district === district), districtRows, districtPicked: !!districtPick,
    /* WHY THERE IS OR IS NOT A PICKER, so the panel can say it instead of leaving a button that never explains itself:
       'districts' rows to pick from, 'no-ticket' a venture whose door no district prices, 'no-districts' a city the
       census does not map. */
    doorBasis: districtRows.length ? 'districts' : (cityHasDistricts ? 'no-ticket' : 'no-districts'),
    shelfHeld, stockNeeded, stockWeeks, stockShort: stockNeeded > 0 && shelfHeld < stockNeeded,
    /* kept for the older panels: the same verdict, expressed the new way */
    curNet: curAfter, newNet: newAfter, revLoss: 0,
    /* the warning is about a priced door: with no district picked the door is not priced yet, so the panel asks for one
       instead of calling the move a loss */
    turnsLoss: !!district && curAfter !== null && newAfter !== null && curAfter >= 0 && newAfter < 0
  };
}

/* v844 - A MOVE IS A FIT-OUT OF DAYS, NOT A WIPED MONTH. Parent ruling, 7 Dec 2026: a move on the same street closes the shop
   for ten days and a move to a different street for twenty, the lost trade is the share of the month those days represent, and
   no move ever zeroes a month's takings again. The days are kept on the premises record so the month that settles reads them. */
export const MOVE_FITOUT_DAYS_SAME_STREET = 10;
export const MOVE_FITOUT_DAYS_OTHER_STREET = 20;
/* the default the month falls back to when an older save carries a move and no day count */
export const MOVE_FITOUT_DAYS_DEFAULT = 20;

/* v844 - A BIGGER FLOOR HAS TO PAY: THE SHELF MOVES WITH THE SHOP. A moved shop kept the shelf it opened with, so a 500 and a
   750 floor both sold what a 250 shelf could serve and the month read limit "stock" at both: measured on egy/Cairo retail,
   2026, 250 m2 took 2,296,873, 500 took 2,417,920 and 750 took the same 2,417,920, while the rent rose with the unit. The
   shelf is now sized to what the shop can serve at the new floor, by settling one month on a copy with the shelf out of the way
   (the same probe the press uses at launch), and the player pays the difference between that shelf and the stock he already
   holds, which is the number the confirm dialog shows him before he commits. */
export function resizeShelfForFloor(S, biz, areaM2, district = null, opts = {}) {
  const trade = String(biz.typeId || '');
  const held = Math.round(Number(shelfValueLocal(S, biz)) || 0);
  const probe = JSON.parse(JSON.stringify(biz));
  probe.premises = { ...(probe.premises || {}), areaM2: Number(areaM2) || null, district: district || (probe.premises && probe.premises.district) || null };
  probe.premises.moveMonthIdx = null; probe.premises.moveYear = null; probe.premises.moveMonth = null;
  probe._moveLostApplied = null;
  probe.shelf = {}; for (const k of Object.keys(biz.shelf || {})) probe.shelf[k] = 1000000;
  probe.shelfSeeded = true;
  let served = 0;
  try {
    const st = cloneForPreview(S) || JSON.parse(JSON.stringify(S));
    /* v862 - a probe is a quote */
    st.quoteMode = true;
    st.career = st.career || {};
    st.career.businesses = [probe];
    const pl = computeBusinessMonthFull(st, probe, { varianceOff: true });
    served = (pl && Array.isArray(pl.items) ? pl.items : []).reduce((a, x) => a + (Number(x.units) || 0), 0);
  } catch (_e) { served = 0; }
  const plan = served > 0 ? openingStockPlan(S, trade, { unitsPerMonth: Math.round(served) }) : null;
  const need = plan && plan.ok ? Math.round(Number(plan.cost) || 0) : 0;
  const extra = Math.max(0, need - held);
  if (opts.charge && plan && plan.ok) {
    if (extra > 0) walletMove(S, -extra, `Stock for the bigger floor at ${biz.name}`, 'business');
    biz.shelf = Object.assign({}, plan.lines);
    biz.shelfSeeded = true; biz.shelfMonthKey = null; biz.shelfMonthStart = null;
  }
  return { ok: !!(plan && plan.ok), served: Math.round(served), need, held, extra };
}

export function rentBusinessPremises(S, biz, unitId, opts = {}) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to house.' };
  /* a shop that has settled a month is not moved by a single tap: the screen must confirm, having shown the numbers */
  const traded = !!(biz.premises && (biz.history || []).length > 0);
  if (traded && opts.confirmedMove !== true) {
    const preview = businessMovePreview(S, biz, unitId);
    if (preview.ok) {
      return {
        ok: false, needsMoveConfirm: true, preview,
        msg: `This moves ${biz.name} out of ${preview.curLabel}. Check the new rent and takings before you agree.`
      };
    }
  }
  /* Units are resolved in the BUSINESS's city, never the player's:
     a branch in Alexandria rents Alexandrian units, and a unit from
     another city is refused in plain words. */
  if (typeof unitId === 'string' && unitId.startsWith('dev:')) {
    const du = ((S.propertyDev && S.propertyDev.units) || []).find((x) => 'dev:' + x.id === unitId);
    if (!du || du.sold) return { ok: false, msg: 'That unit is not yours any more.' };
    const holder = unitHeldBy(S, du);
    if (holder && holder.id !== biz.id) return { ok: false, msg: `${holder.name} already trades from that unit. A unit holds one business.` };
    if (du.businessId) return { ok: false, msg: 'You run that floor as a supermarket.' };
    if (du.rented) return { ok: false, msg: 'That unit is rented to a tenant. Letting it and trading from it are alternatives.' };
    if (du.kind !== 'shop') return { ok: false, msg: 'Only a shop floor can hold a shop.' };
  }
  const unit = listCommercialPremises(S, biz.city, biz.country||S.country, biz.figuresCurrency||biz.country||S.country, biz, opts.district || (biz.premises && biz.premises.district) || null).find((u) => u.unitId === unitId);
  if (!unit) return { ok: false, msg: 'That unit is not available here.' };
  if (unit.city && biz.city && unit.city !== biz.city) {
    return { ok: false, msg: `That unit is in ${unit.city}. ${biz.name} trades in ${biz.city}. A business rents place in its own city.` };
  }
  if (unit.kind === 'owned' && unit.propId) {
    const prop = (S.housing.properties || []).find((p) => p.id === unit.propId);
    if (!prop) return { ok: false, msg: 'You no longer own that property.' };
    if (prop.country !== biz.country) {
      return { ok: false, msg: `${biz.name} trades in ${countryNameInSentence(biz.country)}. This property is in ${countryNameInSentence(prop.country)}.` };
    }
  }
  const rentCharge=Math.round(convertCurrency(unit.monthlyRentLocal,biz.figuresCurrency||biz.country||S.country,S.country,S.year));
  if (unit.kind === 'rented' && S.money.cash < rentCharge) {
    return { ok: false, msg: `The first month's rent is ${formatMoney(unit.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country)}, you have ${formatMoney(S.money.cash, S.country)}.` };
  }
  const oldLabel = biz.premises ? biz.premises.label : null;
  /* v572 - A MOVE IS A FIT-OUT WHATEVER IT MOVES INTO. Moving into a unit set the premises and never marked the month, so a
     shop was promised a street door and kept trading through the refit. The month that settles next trades nothing, exactly
     as the preview says. */
  /* v624 - A BUSINESS LEAVING HOME HAS NO CUSTOMERS TO LOSE. The launch path already holds that a first opening in a unit has
     no fit-out month ("There is no fit-out month for a first opening"); a business healed back to home and then signed into
     its first unit was charged one anyway, so the month it opened its shopfront took nothing against 6,390 of rent, and the
     panel could only promise "about 0 of takings" because a home has no door to price. The fitted-out month stays for a move
     between units, where a street of customers is really left behind. */
  const wasHomed = !biz.premises || ['home','unhoused'].includes(String(biz.premises.kind || 'home'));
  const nextMoveIdx = wasHomed ? null : S.year * 12 + S.month + 1;
  /* v844 - HOW LONG THE SHOP IS SHUT. Ten days for a move on the same street, twenty for a different one (parent ruling, 7 Dec
     2026). A first opening in a unit has no fit-out at all. */
  const oldStreet = biz.premises && biz.premises.district ? String(biz.premises.district) : null;
  const fitOutDays = wasHomed ? 0 : ((oldStreet && oldStreet === String(unit.district || unit.rentDistrict || opts.district || '')) ? MOVE_FITOUT_DAYS_SAME_STREET : MOVE_FITOUT_DAYS_OTHER_STREET);
  /* v624 - THE RENT IS TAKEN ONCE, IN THE MONTH IT BELONGS TO. This charged a month of rent at signing and the month's own
     P&L charged the same month again, so every player who signed a rented unit paid it twice - and on a business whose
     books are in another currency the signing charge went through a converter, which is how a 20,655 EGP branch rent
     appeared as 370 USD next to the same rent charged again in the month. The month's P&L is the one owner.
     THE ONE GAP THIS OPENS, CLOSED HERE: if the signing month's books have already settled, that month will never charge
     the new rent, and the player would get the rest of the month for nothing. So the charge stays for exactly that case -
     the month already settled - and nowhere else. */
  const monthSettled = !!biz.lastPL && Number(biz.lastPL.year) === S.year && Number(biz.lastPL.month) === S.month;
  if (unit.kind === 'rented' && monthSettled) {
    walletMove(S, -rentCharge, `First month's rent, ${unit.label} for ${biz.name} (this month's books had already settled)`, 'business');
  }
  /* v572 - the district he picked on the confirm panel is part of the move, not a second decision afterwards */
  /* v759 - A SHOP REMEMBERS THE DISTRICT ITS RENT WAS PRICED FOR. The unit carries rentDistrict - the district whose rent row set
     the rate - and nothing copied it onto the premises, so every rented shop stood in "nowhere" and no rule that needed to know who
     lives outside the door could run. unit.district stays what it always meant (a unit in the player's own building); this is the
     district the rent came from, kept so the month can read it. Existing premises keep the null they had. */
  const keepDistrict = unitStreet(unit) || opts.district || (biz.premises && biz.premises.district ? biz.premises.district : null);
  /* v624 - A UNIT THE PLAYER TAKES IS A PLACEMENT ON RECORD, AND IT SUPERSEDES A HELD MOVE. v621 taught the repair path to
     drop a held move the moment a unit was placed, but the player's own confirm wrote this record by hand and left the held
     one in place: the lease repair had held a small shop for next month, the player then signed the medium one, and the
     month rolled in the OLD unit at its old rent while the screen read the new one, with the first month's rent on the new
     unit already paid and gone. placeBusinessInUnit drops the held move and marks the unit as placed, so a later heal can
     tell the player's placement from a move a repair made on its own. */
  placeBusinessInUnit(biz, {
    district: keepDistrict,
    districtFromUnit: !!unit.district,
    kind: unit.kind,
    unitId: unit.unitId,
    label: unit.label,
    /* v560 - THE FLOOR HE IS PAYING FOR. The unit has always carried its area and its rent per square metre; the
       premises record kept neither, so a bigger unit bought rent and bills and no trade. */
    areaM2: Number(unit.areaM2) || null,
    frontageM: frontageFromArea(Number(unit.areaM2) || null),
    monthlyRentLocal: unit.monthlyRentLocal,
    conditionPct: unit.conditionPct,
    valueNative: unit.valueNative,
    /* v579 - A MOVE DOES NOT MAKE A SHOP NEW. The opening ramp (half the settled trade in the first month, full after a
       year) was restarted by every lease and every move, so a shop with years of custom moved onto a better street and
       traded like a shop that opened last week: the premises desk quoted the move at its real trade and the settled month
       then paid half of it. The ramp belongs to the shop's age, so it keeps the age it has: its own lease date, or the
       month it was founded. A business renting its first unit still ramps from the start, as it should. */
    rentedYear: Number(biz.premises && biz.premises.rentedYear) || Number(biz.foundedYear) || S.year,
    rentedMonth: Number(biz.premises && biz.premises.rentedMonth) || Number(biz.foundedMonth) || S.month,
    lastDecayYear: S.year,
    leaseMonthsLeft: unit.kind === 'rented' ? 12 : null,
    lastReviewYear: null,
    lastReviewMonth: null,
    pendingReview: null,
    /* the month that will settle next is the fit-out: the shop shuts for these days, rent and wages still running */
    fitOutDays,
    moveMonthIdx: nextMoveIdx,
    moveYear: nextMoveIdx ? Math.floor((nextMoveIdx - 1) / 12) : null,
    moveMonth: nextMoveIdx ? ((nextMoveIdx - 1) % 12) + 1 : null,
  });
  recordJournal(S, oldLabel
    ? `${biz.name} moved out of ${oldLabel} and into ${unit.label}${unit.kind === 'rented' ? ` at ${formatMoney(unit.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country)} a month` : ' (a property you own, so no rent)'}.`
    : `${biz.name} set up in ${unit.label}${unit.kind === 'rented' ? ` at ${formatMoney(unit.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country)} a month` : ' (a property you own, so no rent)'}.`, 'business');
  /* v844 - THE SHELF MOVES WITH THE SHOP. Only a move between units: a first lease is given its shelf by the launch. */
  let shelfMoved = null;
  if (!wasHomed) {
    try { shelfMoved = resizeShelfForFloor(S, biz, unit.areaM2, keepDistrict, { charge: true }); } catch (_e) { shelfMoved = null; }
    if (shelfMoved && shelfMoved.ok && shelfMoved.extra > 0) {
      recordJournal(S, `${biz.name}: the shelf for ${unit.label} cost ${formatMoney(shelfMoved.extra, biz.figuresCurrency || biz.country || S.country)}, ${shelfMoved.served} units a month at this floor.`, 'money');
    }
  }
  return {
    ok: true, shelfMoved, fitOutDays,
    msg: unit.kind === 'rented'
      ? `${biz.name} is now in ${unit.label}, ${formatMoney(unit.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country)} a month, charged every month from the P&L.${fitOutDays ? ` It shuts for ${fitOutDays} days while it is fitted out.` : ''}${shelfMoved && shelfMoved.extra > 0 ? ` The shelf for this floor costs ${formatMoney(shelfMoved.extra, biz.figuresCurrency || biz.country || S.country)} more.` : ''}`
      : `${biz.name} now trades from ${unit.label}. No rent, you own it.`,
  };
}

/* Run the business from home. No rent, revenue x0.8, level capped at 2.
   If the business was already bigger than a home operation, it is cut
   back to level 2 and the player is told — a kitchen table cannot hold
   a level-4 operation. */
/* v532 — the retreat is shown before it is taken, like any other move: no cost, but the takings and the level cap change. */
export function businessHomePreview(S, biz) {
  if (!biz) return { ok: false, msg: 'No business to house.' };
  const last = biz.lastPL || null;
  const rev = last ? Math.round(Number(last.revenue) || 0) : 0;
  const net = last ? Math.round(Number(last.net) || 0) : null;
  const rent = Math.round(Number(biz.premises?.monthlyRentLocal) || 0);
  /* the home multiplier the P&L already uses for a home-based business */
  const revThen = Math.round(rev * BUSINESS_HOME_REV_MULT);
  const levelCap = businessLevelCap({ ...biz, premises: { kind: 'home' } });
  return {
    ok: true, from: biz.premises?.label || 'no place yet', rev, revThen, net,
    netThen: net === null ? null : net + rent - (rev - revThen),
    rentSaved: rent, levelCap, level: Number(biz.level || 1), cut: Number(biz.level || 1) > levelCap
  };
}

/* v624 - ONE FUNCTION SETS A UNIT. Three writers used to write biz.premises by hand and each remembered a different part of
   the record: the repair paths dropped a held move and marked the unit as placed (v621), the player's own confirm did
   neither. So a unit he signed was overwritten at the next turn by a move the repair had held for it, and the heal, seeing a
   unit with no placement on it, treated the player's shop as its own repair and put it back. Every writer goes through this
   function now, so a unit is either set here, with the held move dropped and the placement on record, or it is not set. */
export function placeBusinessInUnit(biz, prem) {
  if (!biz || !prem) return null;
  delete biz.pendingPremises;
  biz.premises = { ...prem, placedVia: 'move' };
  try { ensurePremisesSize(biz); } catch (e) {}
  biz.maxLevel = businessLevelCap(biz);
  return biz.premises;
}

/* v561 - A BUSINESS TRADES FROM A UNIT WITH A RENT. Home is not a premises: a house has no shopfront, brings less passing
   trade and caps the business. Every path that used to hand a business a home now hands it the smallest real unit its own
   trade can use, in its own city, at that unit's own rent, or gets null and refuses. */
export function houseBusiness(S, biz) {
  if (!S || !biz) return null;
  const book = biz.figuresCurrency || biz.country || S.country;
  const city = biz.city || S.city, country = biz.country || S.country;
  let unit = null;
  try {
    unit = (listCommercialPremises(S, city, country, book, biz) || [])
      .filter(u => u && u.kind === 'rented' && familyOfUnitId(u.unitId) !== 'storage')[0] || null;
  } catch (e) { unit = null; }
  if (!unit) return null;
  /* v624 - a business housed without being asked which unit (a move to another city) is still a placement on record: a move
     held for a unit in the city it is leaving does not follow it. */
  placeBusinessInUnit(biz, { kind: 'rented', unitId: unit.unitId, label: unit.label, district: unit.district || unit.rentDistrict || null, city,
    areaM2: Number(unit.areaM2) || null, frontageM: frontageFromArea(Number(unit.areaM2) || null),
    monthlyRentLocal: Number(unit.monthlyRentLocal) || 0, conditionPct: Number(unit.conditionPct ?? 90), valueNative: unit.valueNative ?? null,
    rentedYear: S.year, rentedMonth: S.month,
    lastDecayYear: S.year, leaseMonthsLeft: 12, lastReviewYear: null, lastReviewMonth: null, pendingReview: null });
  return unit;
}

export function setBusinessHomePremises(S, biz, opts = {}) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to house.' };
  /* v561 - THERE IS NO WAY BACK HOME. A business trades from a unit with a rent; moving one back into a house was a way to
     keep the trade and drop the rent, and it left businesses with no shopfront and a level cap of two. */
  return { ok: false, msg: `${biz.name} trades from a unit with a rent. There is no home to move it back to.` };
}

/* Repair cost: 5% of the unit's value per 10 condition points restored,
   restoring fully to 100. The amount is stated before the player pays;
   a home business has nothing to repair. */
export function repairCostLocal(S, biz) {
  if (!biz || !biz.premises || biz.premises.kind === 'home') return 0;
  const cond = Number(biz.premises.conditionPct ?? 100);
  if (cond >= 95) return 0;
  const steps = Math.ceil((100 - cond) / 10);
  /* v607 - A REPAIR IS PRICED OFF THE UPKEEP IT REPLACES. This read 5% of the unit's stored value, and a unit that launched
     with no value fell back to a figure the screen had to invent: ten points of condition on his shop read 28,755, nine
     months of rent, beside a month that charges 320 of Repairs and upkeep. A month's upkeep is what the place takes to keep
     standing, so a repair is that month for every ten points it puts back: 320 on that shop, and the button is worth
     pressing. The month and the button read the same function. */
  const upkeepMonth = repairsUpkeepLocal(S, biz);
  return Math.max(1, Math.round(upkeepMonth * steps));
}

export function repairBusinessPremises(S, biz) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to repair.' };
  if (!biz.premises) return { ok: false, msg: `${biz.name} has no place yet to repair, rent a unit or run it from home first.` };
  if (biz.premises.kind === 'home') return { ok: false, msg: 'A home business has no commercial place to repair.' };
  const cond = Number(biz.premises.conditionPct ?? 100);
  if (cond >= 95) return { ok: false, msg: `${biz.premises.label} is already in good shape (${Math.round(cond)}%).` };
  const cost = repairCostLocal(S, biz);
  const charge = Math.round(convertCurrency(cost,biz.figuresCurrency||biz.country||S.country,S.country,S.year));
  if (S.money.cash < charge) {
    return { ok: false, msg: `Repairing ${biz.premises.label} from ${Math.round(cond)}% to 100% costs ${formatMoney(cost, biz.figuresCurrency||biz.country||S.country)}. You have ${formatMoney(S.money.cash, S.country)}.` };
  }
  walletMove(S, -charge, `Repairs at ${biz.premises.label} for ${biz.name}`, 'business');
  biz.premises.conditionPct = 100;
  /* An owned property's own condition is the same condition — fixing
     the shop fixes the property record too. */
  if (biz.premises.kind === 'owned' && typeof biz.premises.unitId === 'string' && biz.premises.unitId.startsWith('dev:')) {
    const du = ((S.propertyDev && S.propertyDev.units) || []).find((x) => 'dev:' + x.id === biz.premises.unitId);
    if (du) du.conditionPct = 100;
  } else if (biz.premises.kind === 'owned' && biz.premises.unitId) {
    const propId = biz.premises.unitId.replace(/^prop:/, '');
    const prop = (S.housing.properties || []).find((p) => p.id === propId);
    if (prop) prop.conditionPct = Math.max(Number(prop.conditionPct ?? 0), 100);
  }
  recordJournal(S, `You paid ${formatMoney(cost, biz.figuresCurrency||biz.country||S.country)} to repair ${biz.premises.label} for ${biz.name}, condition back to 100%.`, 'business');
  return { ok: true, msg: `${biz.premises.label} repaired to 100% for ${formatMoney(cost, biz.figuresCurrency||biz.country||S.country)}.` };
}

/* --------------------------------------------------------------------------
   Rent renewal — the Verdant hold-the-line.

   v675 - A RENT MOVES AT A LEASE EVENT AND NOWHERE ELSE. A signed fixed-term lease does not re-price mid-term for any
   reason: not a review nobody asked for, not a market row that moved under it, not a correction to a row. The one moment a
   rent can change is the lease's own event, when its term has run out and it is renewed.

   TWO THINGS CAN BRING A NEW RENT AT THAT EVENT, and the card says which:
   - a renewal, where the desk's current quote for the same unit is offered;
   - a correction, where a figure that was wrong has been re-measured, and the corrected rent lands at the renewal instead
     of moving a live contract.
   Before this the review was switched off entirely, so a lease signed in 1995 still charged its 1995 rent in 1998 with no
   way for it to move; now the event exists and a review can only happen at it.

   A rented lease runs 12 months. reviewBusinessRent PROPOSES the renewal rent and stores it as pendingReview - nothing is
   charged yet. The player sees it BEFORE accepting, on the card and in the message. acceptBusinessRentReview writes it into
   premises.monthlyRentLocal - the same field the P&L reads - so the rent charged from next month IS the rent shown, and it
   records which of the two events it was. Declining keeps the old rent for 3 more months, then the lease comes up again.
   -------------------------------------------------------------------------- */

export function rentReviewDue(S, biz) {
  /* v675 - THE EVENT, NOT A REVIEW. A rent can only move when the lease's own term has run out; while the term is running
     the answer is no, whatever the market has done and whatever a row now says. The countdown is tickBusinessPremisesMonth,
     and a lease that reaches zero stays there until it is renewed, so this asks "has the term ended", never "is it worth
     reviewing". */
  if (!biz || !biz.premises || biz.premises.kind !== 'rented') return false;
  const left = Number(biz.premises.leaseMonthsLeft);
  return !(left > 0);
}

/* THE RENEWAL IS QUOTED, NOT INVENTED. The new rent at a renewal is the desk's own current quote for the same unit in the
   same city and district, which is what a new tenant would be charged today - the same call the Places list makes, so the
   card and the renewal cannot disagree. A unit the desk no longer prices renews at the rent it already pays. */
export function renewalRentFor(S, biz) {
  const p = biz && biz.premises;
  if (!p || p.kind !== 'rented') return null;
  const units = listCommercialPremises(S, biz.city, biz.country || S.country, biz.figuresCurrency || biz.country || S.country, biz, p.district || null) || [];
  const same = units.find(u => u && u.unitId === p.unitId);
  const rent = Number(same && same.monthlyRentLocal);
  return Number.isFinite(rent) && rent > 0 ? Math.round(rent) : null;
}

export function reviewBusinessRent(S, biz) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to review.' };
  if (!biz.premises || biz.premises.kind !== 'rented') {
    return { ok: false, msg: `${biz.name} has no rented lease to review.` };
  }
  if (biz.premises.pendingReview) {
    const p = biz.premises.pendingReview;
    return { ok: true, msg: `The landlord already proposed ${formatMoney(p.newRentLocal, biz.figuresCurrency||biz.country||S.country)} a month (was ${formatMoney(biz.premises.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country)}). Accept it on the business card, or decline it.` };
  }
  if (!rentReviewDue(S, biz)) {
    return { ok: false, msg: `The lease on ${biz.premises.label} still has its term to run. The rent moves at the renewal, not before.` };
  }
  const oldRent = Number(biz.premises.monthlyRentLocal || 0);
  /* A correction that was waiting lands here, at the lease event; otherwise the renewal is the desk's current quote. */
  const corr = biz.premises.rentCorrection && Number(biz.premises.rentCorrection.newRentLocal) > 0 ? biz.premises.rentCorrection : null;
  const quoted = corr ? Math.round(Number(corr.newRentLocal)) : renewalRentFor(S, biz);
  const newRent = quoted && quoted > 0 ? quoted : oldRent;
  const cause = corr ? 'correction' : 'renewal';
  biz.premises.pendingReview = { newRentLocal: newRent, cause, fromRentLocal: oldRent, proposedYear: S.year, proposedMonth: S.month };
  const why = cause === 'correction'
    ? 'a figure under this lease was corrected, and the corrected rent lands at the renewal rather than moving a live contract'
    : "that is the desk's quote for this unit today";
  recordJournal(S, `The lease on ${biz.premises.label} is up for renewal, so ${biz.name} was offered ${formatMoney(newRent, biz.figuresCurrency||biz.country||S.country)} a month (was ${formatMoney(oldRent, biz.figuresCurrency||biz.country||S.country)}); ${why}. You have not accepted it yet.`, 'business');
  return {
    ok: true,
    msg: `${cause === 'correction' ? 'Correction at the renewal' : 'Renewal'}: the rent for ${biz.premises.label} would be ${formatMoney(newRent, biz.figuresCurrency||biz.country||S.country)} a month (was ${formatMoney(oldRent, biz.figuresCurrency||biz.country||S.country)}). Nothing changes until you accept; the old rent is still what is charged.`,
  };
}

export function acceptBusinessRentReview(S, biz) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to review.' };
  if (!biz.premises || !biz.premises.pendingReview) {
    return { ok: false, msg: 'There is no rent proposal waiting.' };
  }
  const p = biz.premises.pendingReview;
  const oldRent = Number(biz.premises.monthlyRentLocal || 0);
  const cause = p.cause === 'correction' ? 'correction' : 'renewal';
  biz.premises.monthlyRentLocal = p.newRentLocal;
  biz.premises.rentedYear = S.year;
  biz.premises.rentedMonth = S.month;
  biz.premises.lastReviewYear = S.year;
  biz.premises.lastReviewMonth = S.month;
  biz.premises.leaseMonthsLeft = 12;
  /* WHICH OF THE TWO IT WAS, ON THE RECORD THE CARD READS. A rent that moved says at what event and why, so the figure on
     the card can never read as a silent change. */
  biz.premises.lastRentEvent = { cause, year: S.year, month: S.month, fromLocal: oldRent, toLocal: p.newRentLocal };
  biz.premises.pendingReview = null;
  biz.premises.rentCorrection = null;
  recordJournal(S, `You renewed the lease on ${biz.premises.label} for ${biz.name} at ${formatMoney(p.newRentLocal, biz.figuresCurrency||biz.country||S.country)} a month (was ${formatMoney(oldRent, biz.figuresCurrency||biz.country||S.country)}), ${cause === 'correction' ? 'at the renewal and on a correction to a figure under it' : 'at the renewal'}. That is the rent the business is charged from next month.`, 'business');
  return {
    ok: true,
    msg: `Accepted: rent is now ${formatMoney(p.newRentLocal, biz.figuresCurrency||biz.country||S.country)} a month, that is the rent charged from next month, not the old ${formatMoney(oldRent, biz.figuresCurrency||biz.country||S.country)}.`,
  };
}

export function declineBusinessRentReview(S, biz) {
  ensureExtendedState(S);
  if (!biz) return { ok: false, msg: 'No business to review.' };
  if (!biz.premises || !biz.premises.pendingReview) {
    return { ok: false, msg: 'There is no rent proposal waiting.' };
  }
  biz.premises.pendingReview = null;
  biz.premises.leaseMonthsLeft = 3;
  recordJournal(S, `You did not renew the lease on ${biz.premises.label} for ${biz.name}. The rent it was signed at stands for 3 more months; the renewal comes up again then, and the rent does not move before it.`, 'business');
  return { ok: true, msg: 'Declined. The rent it was signed at stands for 3 more months; the renewal comes up again then, and the rent does not move before it.' };
}

/* --------------------------------------------------------------------------
   Render — the premises section of a business card. Returns an HTML
   string. The coordinator wires it into the Ventures card (Worker 1
   owns that render); the rent shown here is premises.monthlyRentLocal,
   the same field the P&L charges, so the card can never promise a rent
   the ledger does not charge.
   -------------------------------------------------------------------------- */

function esc(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* v515: the districts a shop in this city can be placed in, the ones with a population figure. */
export function districtsForCity(city, country = null) {
  /* The census is Egypt's: an omitted country lists districts only where the
     named city is a census city, derived from the rows, never assumed. */
  if (!country) {
    const censusCity = Object.keys(DISTRICT_CENSUS).some(d => cityForDistrict(d, 'egy', 2026) === city);
    if (!censusCity) return [];
    country = 'egy';
  }
  if (country !== 'egy') return [];
  return Object.keys(DISTRICT_CENSUS).filter(d => { try { return cityForDistrict(d, country, 2026) === city; } catch (e) { return false; } });
}

/* v557 - WHAT CAN RUN FROM HOME. A home has no shopfront, no counter and no passing trade, so only the trades that
   are one or two people at a desk or a laptop can run from one. A roastery, cafe, bakery, shop or workshop cannot: it
   roasts, cooks or serves from premises a customer walks into. The cap is two people, which is what a spare room holds. */
export const HOME_ALLOWED_TYPES = [
  'software_startup', 'saas_ai_agency', 'consulting', 'accounting_firm', 'audit_tax_firm', 'architecture_studio',
  'interior_arch', 'prop_brokerage', 'wedding_planner', 'ecommerce', 'law_firm', 'travel_agency', 'enterprise_software',
  /* v222 - A TECH FOUNDER LAUNCHES IN THE HOME STUDIO AT RENT 0 (design call). The startup's own office ladder opens there
     (techStartup.js TECH_OFFICES, rent 0), so the trade has to be one a home can hold, or the repair pass below re-houses it
     in a rented room on the first settlement and the ruling is undone. */
  'tech_founder',
];
export const HOME_STAFF_CAP = 2;
export function homeAllowedForType(typeId) { return HOME_ALLOWED_TYPES.includes(String(typeId || '')); }
export function homeRefusal(typeId) {
  if (homeAllowedForType(typeId)) return null;
  return 'A home has no shopfront, so this one cannot run from one. Sign a lease.';
}
/* A business that is already at home with more people than a home can hold (an older save, before the gate) is told so
   and cannot hire again until it signs a lease. Nothing already there is cut: people are not furniture. */
export function homeOverCapacity(biz) {
  if (!biz || biz.premises?.kind !== 'home') return false;
  return (biz.staff || []).length > HOME_STAFF_CAP;
}
/* v557 - a move costs a fit-out and loses the month's trade. The month is marked on the premises and the P&L reads it
   once, so a shop that changes address trades nothing that month while its rent and wages still run. */
export function movedThisMonth(S, biz) {
  const p = biz && biz.premises;
  if (!p || p.kind === 'home') return false;
  return Number(p.moveMonthIdx) === S.year * 12 + S.month;
}
export function applyMoveLostTrade(S, biz, pl) {
  if (!pl || !movedThisMonth(S, biz)) return pl;
  const idx = S.year * 12 + S.month;
  if (biz._moveLostApplied === idx) return pl;
  biz._moveLostApplied = idx;
  /* v844 - the same days rule the month applies, so this copy can never say something the settlement does not */
  const days = Math.max(0, Math.min(30, Math.round(Number(biz.premises && biz.premises.fitOutDays) || MOVE_FITOUT_DAYS_DEFAULT)));
  const share = Math.min(1, days / 30.4);
  pl.moveLostTrade = true;
  pl.revenueBeforeMove = pl.revenue;
  pl.fitOutDays = days;
  pl.fitOutShare = Number(share.toFixed(4));
  pl.revenue = Math.round(Number(pl.revenue) * (1 - share));
  return pl;
}

/* The player says which district the shop stands in. Rent does not change with it: rents here are by unit, not by district. */
/* v532 — placing a traded shop in another district re-prices what that district can give it, so the change is previewed and
   confirmed like a move. A shop with no settled month is placed freely: nothing has traded there yet. */
export function districtChangePreview(S, biz, district) {
  const cur = (biz.premises && biz.premises.district) || null;
  const now = shopDemand({ typeId: biz.typeId, district: cur, year: S.year, country: biz.country || S.country });
  const then = shopDemand({ typeId: biz.typeId, district: district || null, year: S.year, country: biz.country || S.country });
  const last = biz.lastPL || null;
  const rev = last ? Math.round(Number(last.revenue) || 0) : 0;
  const ceilNow = now.ok ? Math.round(now.ceilingMonthly) : 0;
  const ceilThen = then.ok ? Math.round(then.ceilingMonthly) : 0;
  const revNow = ceilNow > 0 ? Math.min(rev, ceilNow) : rev;
  const revThen = ceilThen > 0 ? Math.min(rev, ceilThen) : rev;
  const net = last ? Math.round(Number(last.net) || 0) : null;
  return { ok: true, from: cur, to: district || null, ceilNow, ceilThen, revNow, revThen, net, netThen: net === null ? null : net - (revNow - revThen) };
}

/* v572 - THE LAUNCH CARD PRICES A REAL DOOR. A shop launched with no district has no door, so the card projected a few
   hundred pounds a month and a loss until he paid to move it: the game telling him not to play. The same table the lease
   card and the move preview read prices the door here, the unit he would take sets the rent, and the roles the venture
   needs set the payroll. One table, three screens, one arithmetic: takings less the rent and the payroll. */
/* v573 - WHAT THE ROTA HE OPENS WITH CAN ACTUALLY SERVE. The door is what the street feeds; the rota is what the shop can
   hand over the counter. Both are printed, and the month is the smaller of the two, because a card that printed the door
   while five people worked the counter was a promise the month broke. The arithmetic is the settle's own: the chain's paid
   minutes in a month a person, the item's own prep minutes as the load, and the bottleneck role sets the cap. v594 - the
   hours figure is SERVICE.minutesPerMonth, the one number the shop's cap and its rota both read, instead of a second 160
   written out here. */
/* v664 - ONE OWNER FOR THE HEADS A LAUNCH OPENS WITH. The card priced its own payroll (every role the trade hires) while the
   press hired a different set, so the two disagreed on what it costs to open: egy retail printed 1,547,713 "to open" and the
   press charged 1,566,665. The launch's headcount is decided here and nowhere else, and both the card's payroll and the press
   hire read this one function. A footfall trade opens on the reference rota for its floor, trimmed to the larger of what the
   door needs and what the opening hours need; every other trade opens on its own roster, which is what it hired before v663.
   RULING (parent, 4 Dec 2026): the engine's launch quote is the only place a launch's headcount is decided, and the card reads
   its total instead of summing roles. */
/* A TRADE WHOSE WORK IS DONE BY HAND AT THE COUNTER. Its crew is a rota, so the micro cap is about it; a trade whose output is
   per project (a studio, a practice) needs the people who make the thing it sells and is never capped to two. */
const COUNTER_ROLES = new Set(['cashier', 'cleaner', 'sales', 'security', 'driver', 'stock', 'shelf', 'stall', 'server', 'waiter', 'host', 'helper', 'packer']);
export function isCounterTrade(typeId) {
  const trade = String(typeId || '');
  if (FOOTFALL_TRADES.has(trade)) return true;
  const roster = (staffRolesForType(trade) || []).filter(r => r && String(r).toLowerCase() !== 'manager');
  return roster.length > 0 && roster.every(r => COUNTER_ROLES.has(String(r).toLowerCase()));
}
/* v780 - A SHOP PAYS PEOPLE, NOT POSITIONS. Parent ruling, 6 Dec 2026: four is CONCURRENT POSITIONS, not four employees;
   the payroll headcount must be FTE, and the positions a player sees are a different number from the people he pays.
   The trade's role list says WHAT the hands do, never HOW MANY there are: a 45 m2 shop hired ten off that list (cashier,
   manager, cleaner, sales, technician, packager, security, bookkeeper) and paid all ten out of a shop's door.
   Positions come from the counter's own serving arithmetic:
     visits a day = takings a month / DAYS_PER_MONTH / the country's basket
     server-hours a day = visits x the trade's service minutes per sale
     serving positions = ceil(server-hours / the trading day), at least one
     plus one on the floor for stock, deliveries and breaks - a JUDGMENT, not arithmetic, and stated as one
     FTE = positions x trading hours a week / contracted hours a week (2 x 11 x 7 / 38 = 4.05, so four heads paid)
   SERVICE MINUTES ARE PER TRADE. Twelve minutes an item is a kitchen's pace: a sit-down order is cooked and carried; a
   checkout is scanned and paid. A shop is 3 minutes (the parent's two-to-four, midpoint 3).
   THE BASKET IS STATED, NOT SOURCED, for the same reason: this trade has no item catalogue wired to its month (it settles
   on its row), so the basket is the only way to turn takings into visits. Both figures are marked STATED, the way the
   coverage rota's 12 hours and the reference rota's heads already are. */
export const SHOP_TRADING_V780 = { hoursPerDay: 11, daysPerWeek: 7, contractedHoursPerWeek: 38 };
export const SHOP_SERVICE_MINUTES_V780 = { retail_shop: 3, bookstore: 4, supermarket: 3 };
export const SHOP_BASKET_V780 = { usa: 30, deu: 30, gbr: 25, ind: 800, jpn: 3000, egy: 400 };
/* Country gaps A: the other 12 countries read the USA basket (30) as if it
   were local money - 30 TRY or 30 SEK a visit. One simple modelled rule
   fills them from the country's own monthly basket, labelled modelled:
   basket = monthlyBasket2026.foodAdult / 14. Against the six stated rows
   that rule reads usa 37/30, deu 28/30, gbr 24/25, ind 679/800, jpn
   3,714/3,000, egy 250/400 - roughly the stated figures, Egypt the outlier -
   and the six stated rows are kept exact, not regenerated. */
export const SHOP_BASKET_BASIS_V780 = {};
for (const countryId of Object.keys(SHOP_BASKET_V780)) {
  SHOP_BASKET_BASIS_V780[countryId] = { kind: 'stated', basis: 'stated basket, not sourced (v780)' };
}
for (const [countryId, country] of Object.entries(COUNTRIES)) {
  if (SHOP_BASKET_V780[countryId] != null) continue;
  SHOP_BASKET_V780[countryId] = Math.round(country.monthlyBasket2026.foodAdult / 14);
  SHOP_BASKET_BASIS_V780[countryId] = { kind: 'estimate',
    basis: `estimate: own monthlyBasket2026.foodAdult (${country.monthlyBasket2026.foodAdult} ${country.currency}) / 14` };
}
export const SHOP_PAYROLL_TRADES_V780 = new Set(['retail_shop', 'bookstore', 'supermarket']);
export function shopPayrollV780(typeId, country, monthlyRev) {
  const trade = String(typeId || '');
  if (!SHOP_PAYROLL_TRADES_V780.has(trade)) return null;
  const rev = Number(monthlyRev) || 0;
  if (!(rev > 0)) return null;
  const minutes = SHOP_SERVICE_MINUTES_V780[trade] ?? 12;
  /* An unknown country is a named gap, not the USA basket: strict mode
     throws, and in play the function answers null, which every caller
     already handles (they all check the result before reading it). */
  const basket = SHOP_BASKET_V780[String(country || '')];
  if (!(basket > 0)) {
    if (unknownCountryStrict()) {
      throw new Error(`shopPayrollV780: no shop basket for unknown country code "${country}".`);
    }
    return null;
  }
  const visitsPerDay = (rev / DAYS_PER_MONTH) / basket;
  const serverHoursPerDay = visitsPerDay * minutes / 60;
  const serving = Math.max(1, Math.ceil(serverHoursPerDay / SHOP_TRADING_V780.hoursPerDay));
  const positions = serving + 1;
  const fte = Math.max(1, Math.round(positions * SHOP_TRADING_V780.hoursPerDay * SHOP_TRADING_V780.daysPerWeek / SHOP_TRADING_V780.contractedHoursPerWeek));
  return { minutes, basket, visitsPerDay, serverHoursPerDay, serving, positions, fte };
}
/* v879 - THE ROSTER A LAUNCH OPENS WITH FITS THE FLOOR IT OPENS ON. The card prices its payroll off this function's roles and
   the press hires the same roles, but the hire is refused past the floor's own staff ceiling (businessStaff.staffCeilingV829):
   measured Japan 2026, retail shop on a 45 m2 floor, the roster asked for four heads, the ceiling holds three, so the card
   quoted a payroll of 1,189,564 while the press hired 892,173 - one head of daylight between what he was told and what he pays.
   The roster is trimmed to the ceiling here, where the headcount is decided, so the card and the press read one crew. A floor
   that cannot hold the crew the counter needs is then staff-limited in the month, which is a fact about the floor and shows up
   as one, rather than a wage line the shop never pays. */
export function launchOpeningRoster(S, typeId, opts = {}) {
  let out = launchOpeningRosterBody(S, typeId, opts);
  /* Margin rules: total labour heads including the manager equal the coverage heads. A manager-run shop hires one fewer duplicate hand; every catalogue role stays covered. */
  if (out && Array.isArray(out.roles) && out.roles.length > 1 && String(opts.runBy || '') === 'manager' && ['cafe','restaurant','bakery','roastery_chain','salon','barber','gym','retail','retail_shop','bookstore','supermarket','fruit_stall'].includes(String(typeId || ''))) {
    const vc = getVentureCatalog(catalogVentureId(typeId));
    const itemRoles = vc && Array.isArray(vc.items) ? [...new Set(vc.items.map(i => itemRoleFor(typeId, i.prepRole || 'staff')))] : [];
    const counts = {}; for (const r of out.roles) counts[r] = (counts[r] || 0) + 1;
    let drop = -1;
    for (let i = out.roles.length - 1; i >= 0; i--) { if (counts[out.roles[i]] > 1 || !itemRoles.includes(out.roles[i])) { drop = i; break; } }
    if (drop >= 0) { const roles = out.roles.filter((_, i) => i !== drop); out = { ...out, roles, heads: roles.length }; }
  }
  /* v9xx - THE MANAGER IS ONE OF THE ROTA'S HEADS, NOT ONE ON TOP OF IT. The drop above makes room for the manager inside the
     COVERAGE heads, and coverage is not the headcount the trade's money was priced from: a bookshop's reference month is the
     filed book trade's turnover per head for shops of UP TO THREE PEOPLE (ventureCatalog.TRADE_TURNOVER_PER_HEAD_V840, 194,935
     a head against REFERENCE_ROTA 3), while the coverage formula at 45 m2 asks for four. So a manager-run bookshop hired three
     hands and paid a manager beside them: four paid heads on a month priced for three, and its personnel line read 29.8 per
     cent of takings against the 19.0 the filing publishes for the class. The manager takes one of the rota's places, so total
     paid heads are the trade's reference rota and the payroll answers the same headcount the takings do.
     LAUNCH ONLY (managerInRota): a shop already on the books keeps the crew it hired and the capacity it was priced at. */
  if (out && Array.isArray(out.roles) && out.roles.length && opts.managerInRota === true && String(opts.runBy || '') === 'manager') {
    const rota = referenceRotaFor(typeId, Number(opts.areaM2) > 0 ? Number(opts.areaM2) : REFERENCE_ROTA_AREA);
    if (rota > 0 && out.roles.length + 1 > rota) {
      const roles = out.roles.slice(0, Math.max(1, rota - 1));
      out = { ...out, roles, heads: roles.length };
    }
  }
  /* v9xx - THE OWNER IS ONE OF THE ROTA'S HEADS TOO, the owner-run counterpart of the manager rule above. An owner-run launch
     hired the coverage roster (four heads at 45 m2) and the owner then stood in the shop beside them, so five people served a
     month whose takings are priced for three and four of them were paid. The filing's personnel share already contains the
     owner's wage, so a full coverage roster with the owner on top charges the shop for a person who is not there.
     Measured, Cairo bookshop, owner-run, twelve months: -10.3 per cent at 1998 prices, -13.0 at 2010, -12.7 at 2025, in every
     era, against +0.6 to +2.1 for the manager way, which pays three heads. The owner takes one of the rota's places, so an
     owner-run launch hires the rota less one and its paid heads are the headcount its takings are priced from.
     LAUNCH ONLY (ownerInRota): a shop already on the books keeps the crew it hired and the capacity it was priced at. */
  if (out && Array.isArray(out.roles) && out.roles.length && opts.ownerInRota === true && String(opts.runBy || '') !== 'manager') {
    const rota = referenceRotaFor(typeId, Number(opts.areaM2) > 0 ? Number(opts.areaM2) : REFERENCE_ROTA_AREA);
    if (rota > 0 && out.roles.length + 1 > rota) {
      const roles = out.roles.slice(0, Math.max(1, rota - 1));
      out = { ...out, roles, heads: roles.length };
    }
  }
  /* Margin rules: retail_shop is a footfall trade now, so its roster body returns before the shop-payroll branch;
     attach the record here so card and press pay the same shop wage (India's micro roster hires nobody). */
  if (out) { const shop = shopPayrollV780(typeId, opts.country || S.country, opts.monthlyRev); if (shop && !out.shop) out = { ...out, shop }; }
  if (!out || !Array.isArray(out.roles) || !out.roles.length) return out;
  /* NO FLOOR, NO CEILING: staffCeilingV829 falls back to the absolute cap when it is handed no area, and trimming a launch to
     that number would cut a firm's roster for a floor nobody has chosen yet. The ceiling is a fact about a floor, so it only
     applies where a floor is known. */
  /* v881 - THE CAP IS SCOPED TO THE FLOOR BEING OPENED. The ceiling is a fact about the floor a shop opens on, so the trim
     belongs to the two callers that hire against that floor: the launch's hire and the card that quotes it. The reference read
     that prices the anchor (businessEngine:1823) asks the roster at the reference area to size a month's takings, and a launch
     cap has no business trimming that: it changed a US law firm's month revenue from 74,901 to 94,865 on a 495 m2 practice the
     cap never trimmed. The caller says which read it is; nothing is inferred from the area. */
  if (!opts.floorTrim) return out;
  const area = Number(opts.areaM2) > 0 ? Number(opts.areaM2) : null;
  if (!area) return out;
  /* NOBODY HIRED IS NOTHING TO TRIM: the roster's roles still name the trade's roles while its heads are 0 (the owner serves
     the whole ceiling), and trimming that list turned a shop that hires nobody into one that hires three. */
  if (Number(out.heads) === 0) return out;
  const ceiling = staffCeilingV829({ typeId: String(typeId || ''), premises: { kind: 'rented', areaM2: area } });
  if (!(ceiling > 0) || out.roles.length <= ceiling) return out;
  const roles = out.roles.slice(0, ceiling);
  /* a heads of 0 is an answer (the owner serves the whole ceiling), not a missing value: it stays 0 */
  const outHeads = Number(out.heads);
  const heads = Number.isFinite(outHeads) ? Math.min(outHeads, roles.length) : roles.length;
  return { ...out, roles, heads };
}
/* v880 - THE UNCAPPED ROSTER AT A FLOOR, for the one caller that decides which floor a trade opens on: the default unit asks
   whether a rung's ceiling holds the crew the trade would bring to THAT rung, and the wrapper above has already trimmed that
   crew to whatever floor it was handed, which would make every rung look big enough. */
export function launchOpeningRosterAskedV880(S, typeId, opts = {}) { return launchOpeningRosterBody(S, typeId, opts); }
function launchOpeningRosterBody(S, typeId, { areaM2 = null, country = null, mode = null, monthlyRev = null, capitalInvested = null, runBy = 'self' } = {}) {
  const trade = String(typeId || '');
  /* v676bi - A MICRO TRADE OPENS WITH THE TWO IT NEEDS. A fruit stall opened with five heads (cashier, cleaner, security,
     sales, driver) plus two seeded on top: a stall with a security guard and a driver reads as a fake business, and it also
     paid seven wages out of a stall's takings. The tier is the engine's own (businessSizeTier), read off this trade's takings
     at this floor area and its own catalogue capital, so the launch card's payroll and the press's roster stay one number. */
  const tierCountry = country || S.country;
  /* THE TIER IS THE LAUNCH'S OWN PRICING, not a second estimate. The caller that has already priced the launch passes the two
     figures it priced with (createBusiness: ev.revLocal and ev.capitalLocal, which are what biz.monthlyRev becomes), so the crew
     the card bills and the crew the press hires are sized off one number. A caller with nothing to pass falls back to the
     venture catalogue's own row, converted the same way the launch converts it. */
  /* v804 - and through the alias on the fallback too: a trade whose catalogue is an alias of another has no venture row of
     its own to fall back from, and the un-aliased lookup answered nothing, which sized the crew off a zero. */
  const tierCatalog = findVentureRow(S, trade) || getVentureCatalog(catalogVentureId(trade));
  const tierRev = Number(monthlyRev) > 0 ? Math.round(Number(monthlyRev))
    : (tierCatalog && Number(tierCatalog.monthlyRevUsd2026) > 0
      ? Math.round(convertCurrency(Number(tierCatalog.monthlyRevUsd2026), 'usa', tierCountry, S.year)) : 0);
  const tierCapital = Number(capitalInvested) > 0 ? Math.round(Number(capitalInvested))
    : (tierCatalog && Number(tierCatalog.capitalUsd2026) > 0
      ? Math.round(convertCurrency(Number(tierCatalog.capitalUsd2026), 'usa', tierCountry, S.year)) : 0);
  const micro = (tierRev > 0 || tierCapital > 0)
    && businessSizeTier(S, { monthlyRev: tierRev, capitalInvested: tierCapital, country: tierCountry }) === 'micro';
  const MICRO_HEADS = 2;
  /* the manager is not on this payroll: the launch either runs it himself or hires one and pays that man's own wage */
  const roster = (staffRolesForType(trade) || []).filter(r => r && String(r).toLowerCase() !== 'manager');
  /* v676bi - THE TWO-HEAD CAP IS FOR HAND WORK AT A COUNTER, NOT FOR EVERY MICRO VENTURE. A software studio is micro by takings
     and still needs the people who make the thing it sells: capped at two heads it sold no web_build at all, and a manager-run
     law firm's margin jumped to 40% because the payroll had lost the hands that do the work. So the cap applies only to a trade
     whose whole roster is counter work, and whatever the cap says the roster keeps a head for every role the trade's own
     catalogue items are made by. */
  const microCap = micro && isCounterTrade(trade);
  /* Phase 2 crew/size/wages - MODELLED: the coverage rota scales with frontage. Two
     positions at the 45 m2 reference floor, positions in proportion to sqrt(area/45)
     (the frontage shape demandChain already uses), FTE from open hours over paid hours,
     plus the peak head. 45/90/180 m2 full-time = 5/7/9 heads; before this the coverage
     figure was a flat 5 at every size, so a bigger floor hired nobody extra. */
  const coverageHeadsPhase2 = (() => {
    const area = Number(areaM2) > 0 ? Number(areaM2) : REFERENCE_ROTA_AREA;
    const modeShare = String(mode || '') === 'part_time' ? OWNER_PART_TIME_HOURS / OWNER_FULL_TIME_HOURS : 1;
    const positions = 2 * Math.sqrt(area / REFERENCE_ROTA_AREA);
    const counterWorking = ['cafe','restaurant','bakery','roastery_chain','salon','barber','gym','retail','retail_shop','bookstore','supermarket','fruit_stall'].includes(trade);
    return Math.ceil(positions * (12 * 6 * 4.345 * modeShare) / (SERVICE.minutesPerMonth / 60)) + (counterWorking ? 0 : 1); /* counter trades: ceil is the absence/peak margin and owner/manager is a working head; skilled-service trades keep the peak hand */
  })();
  /* v798 - NOBODY IS HIRED THAT THE FLOOR DOES NOT NEED. The opening crew used to come from the trade's reference rota, which is
     the headcount its 45 m2 reference month was priced from; with the served figure sourced (SHOP_SALES_PER_EMPLOYEE_V798) the
     crew a unit needs is its own ceiling divided by what one head serves, rounded up, and the owner stands in one of those
     places. A 250 m2 shop's 132,750 ceiling needs five heads at 30,808 a head, which is the four hires it opens with; a 45 m2
     shop's 23,895 ceiling needs one head, so it hires nobody and the owner runs it. Without this cap the small shop opened with
     the reference rota's four hires and paid wages it could not earn back. The figure is retail trade on firms that buy and
     resell a shelf, so it applies only to a trade with a stock share. */
  const sourcedCrew = (() => {
    /* v827 - RETAIL ONLY. v798 applied this figure to every trade with a stock share, and a cafe has one, so on the ratio
       tree a 45 m2 Egyptian cafe opened with one head against five on main: a cafe's labour is not resale margin and the
       figure was never sourced for it. The trade that buys and resells a shelf is the one the ratio describes, so the rule
       reaches the retail trade and nothing else. A later pass that wants a cafe's own figure sources it for the cafe; it does
       not inherit this one. */
    if (!(stockShareFor(trade) > 0)) return null;
    if (!/^enterprise_retail$|^retail$|^retail_shop$/.test(String(trade || ''))) return null;
    /* v827 - THE SALES A HEAD CARRIES IS A RATIO TO THE WAGE, NOT A DOLLAR FIGURE CONVERTED AT THE EXCHANGE RATE. v798 read
       the sourced United States figure for the United States alone. Carrying it into another country by converting it at that
       country's rate says an Egyptian retail worker sells 369,697 USD a year, about 1.5 million EGP a month, and it sized a
       250 square metre shop at three heads against a reference rota of twenty-two. The figure is right and the conversion is
       wrong: it assumes a worker's output is the same number of dollars everywhere.
       THE RATIO: 369,697 USD a year (Census SUSB 2022, the v798 row) over QCEW 2022 average annual pay for retail trade,
       NAICS 44-45, 40,455 USD, which is 9.14. The 40,455 was read from a QCEW-based table that marks the 2022 figure as
       published rather than estimated, because bls.gov itself refused to load from this build's network; the caveat is
       recorded here rather than the figure being dropped.
       THE WAGE IS THE TRADE'S OWN COUNTER WAGE IN THAT COUNTRY, through roleWageLocal for the counter role its roster opens
       with, so the rule travels with what a shop actually pays: Egypt 8,240 a month for a cashier, which is 75,301 of sales
       a head a month.
       THE FLOOR IT IS DIVIDED INTO IS THE DOOR THE DISTRICT BRINGS, NOT THE TRADE'S ANCHOR DEMAND FOR THE FLOOR. The anchor
       keeps rising with square metres while the passing trade stops at the frontage the street can carry, so an anchor reading
       hired 18 heads for a 750 square metre shop that sells exactly what the 500 sells, 144,000 of wages on 881,204. The door
       is read through the same demandChain the settled month reads, which is why this is one rule and not a second one beside
       the month's.
       MEASURED, Egypt retail 2025, fresh launch, owner-run: 1 / 6 / 11 / 11 heads at 45 / 250 / 500 / 750 m2, the owner
       standing in one of them. */
    const row = shopSalesPerEmployeeUsdV798('usa');
    if (!row) return null;
    const US_ANNUAL_PAY_V827 = 40455;
    /* THE COUNTER ROLE IS THE ONE THAT MAKES MOST OF THE ITEMS, not the first name on the roster: retail's items are six
       cashier lines and two sales lines, so the trade's counter wage is the cashier's. */
    const counterRole = (() => {
      const vc = getVentureCatalog(catalogVentureId(trade));
      const work = new Map();
      if (vc && Array.isArray(vc.items)) {
        for (const it of vc.items) {
          const role = itemRoleFor(trade, it.prepRole || 'staff');
          work.set(role, (work.get(role) || 0) + Math.max(0.01, Number(it.baselineUnitsPerMonth) || 1) * Math.max(0.01, itemLoadMinutes(it)));
        }
      }
      const best = [...work.entries()].sort((a, b) => b[1] - a[1])[0];
      if (best) return best[0];
      const rolesForWage = staffRolesForType(trade) || [];
      return rolesForWage.find(r => SHOP_COUNTER_ROLES_V780.has(String(r || '').toLowerCase())) || rolesForWage[0] || 'cashier';
    })();
    const counterWageLocal = Number(roleWageLocal(S, counterRole, tierCountry, { typeId: trade, shopPayrollV780: true })) || 0;
    const perHead = counterWageLocal > 0 ? (Number(row.annualUsd) / US_ANNUAL_PAY_V827) * counterWageLocal : 0;
    if (!(perHead > 0)) return null;
    /* the unit's own ceiling, not the trade's reference month: tierRev is the reference month's takings and is the wrong base for
       a unit of another size. */
    const perM2 = shopCeilingPerM2V783(tierCountry);
    const ceilingLocal = perM2 && perM2.perM2Month > 0 ? perM2.perM2Month * (Number(areaM2) || REFERENCE_ROTA_AREA) : 0;
    const base = ceilingLocal > 0 ? ceilingLocal : Math.max(0, Number(tierRev) || 0);
    if (!(base > 0)) return null;
    /* v827 - THE DOOR AT THIS FLOOR, in the city the launch is in, through the month's own chain. */
    const areaForDoor = Number(areaM2) || REFERENCE_ROTA_AREA;
    const anchorRev = Math.max(0, Number(anchoredShopMonthlyDemand(tierCountry, S.year, trade, areaForDoor)) || 0);
    const priceRow = launchRotaCapacity(S, trade, []);
    const avgPriceLocal = priceRow && Number(priceRow.price) > 0 ? Number(priceRow.price) : 0;
    const doorLine = avgPriceLocal > 0 ? anchoredDoor({ anchorMonthlyRevenue: anchorRev, avgItemPrice: avgPriceLocal, country: tierCountry }) : { anchorFootfallDay: 0, anchorUnitsCap: 0 };
    const doorChain = avgPriceLocal > 0
      ? demandChain(S, { typeId: trade, country: tierCountry, city: S.city, premises: { kind: 'shop', district: null, city: S.city, areaM2: areaForDoor } },
        { quality: 30, condition: 90, skill: 50, priceRatio: 1, serviceUnits: Infinity, anchorFootfallDay: doorLine.anchorFootfallDay, anchorUnitsCap: doorLine.anchorUnitsCap })
      : null;
    const doorTakingsLocal = doorChain ? Math.max(0, Number(doorChain.unitsMonth) || 0) * avgPriceLocal : anchorRev;
    const doorBase = doorTakingsLocal > 0 ? doorTakingsLocal : base;
    /* v799 - THE COUNTER STAYS A FLOOR. A shop never opens unable to serve the door it is handed: items a head can hand over in
       a month (itemsPerPerson, 3,460 at 3 minutes an item) times the trade's own average ticket. */
    const anchorCeilLocal = Math.max(0, anchorRev) * anchorCeilingRatio(tierCountry);
    const sellable = anchorCeilLocal > 0 ? anchorCeilLocal : base;
    const ticketLocal = Math.max(0, Number(shopTicketLocal(S, trade)) || 0);
    const counterPerHead = ticketLocal > 0 ? itemsPerPerson() * ticketLocal : 0;
    const counterHeads = counterPerHead > 0 ? Math.ceil(sellable / counterPerHead) : 0;
    /* v827 - A HEAD IS A WHOLE PERSON. A shop hires the number of whole heads its month pays for, rounded down, with the
       owner standing in one of them: a shop that hires on a round-up goes broke on the month it rounds wrong. The counter
       side keeps its own rounding up, because that is a capacity - a shop that cannot hand over what its door brings has lost
       the sale, which is not a rounding question. */
    const doorHeads = Math.max(1, Math.floor(doorBase / perHead));
    /* v884 - THE CATALOGUE DOES NOT DECIDE THE HEADCOUNT. v799 let the counter's capacity raise the crew - items a head can hand
       over in a month times the trade's ticket - and once v879 gave retail_shop a catalogue with cheap household items, that
       ticket fell, the counter's figure rose, and a 45 m2 USA shop opened asking six heads where the floor and the crew rule
       ask none. An item list names the skills a shop must cover and the work one head can hand over; it does not say how many
       people the shop employs. The bodies come from the floor and the crew rule (doorHeads over perHead, and the floor's own
       ceiling where the caller trims), and the roles are then assigned to those heads. counterHeads is still computed and
       returned, so a caller that wants to say the counter is short can say it; it no longer sets the crew. */
    /* the floor's own ceiling over what one head serves, rounded up: the rule v798 states (a 45 m2 shop opens with nobody
       hired, a 250 m2 shop with four) and the one the bodies come from. */
    const ceilingHeads = perHead > 0 && base > 0 ? Math.ceil(base / perHead) : doorHeads;
    const headsNeeded = Math.max(1, ceilingHeads);
    /* v822 - THE CREW IS THE UNIT'S AND ITS HOURS', NOT THE UNIT'S ALONE. v798 sized the crew off the unit's ceiling at full
       opening hours and applied that number to the full-time launch only: the part-time launch took its own coverage rota and
       never read the cap, so a part-time shop hired MORE heads than a full-time one of the same size. Measured on 8e45ca52,
       USA 2026 gym at the reference 45 m2: full time hired 2 (the cap said three heads, the owner in one of them) and part time
       hired 3, which is the inverse of the ruling part time is priced by - a shop open 18 of 40 hours is open less, serves
       less and hires fewer. The same 18/40 the engine already uses for a part-time shop's opening hours (modeFactor below)
       scales the ceiling the crew must serve, so the cap is a property of the unit and its hours and a part-time launch is
       never larger than the full-time launch of the same unit. No new number: the share is OWNER_PART_TIME_HOURS over
       OWNER_FULL_TIME_HOURS, read here instead of copied. */
    const hoursShare = String(mode || '') === 'part_time' ? OWNER_PART_TIME_HOURS / OWNER_FULL_TIME_HOURS : 1;
    const headsForMode = Math.max(1, Math.ceil(headsNeeded * hoursShare));
    return { perHead, headsNeeded, headsForMode, hoursShare, hiresAllowed: Math.max(0, headsForMode - 1), counterPerHead: Math.round(counterPerHead), sellableLocal: Math.round(sellable) };
  })();
  /* v690 - AN OWNER-RUN MICRO COUNTER TRADE HIRES NOBODY, AND THIS IS THE ONE PLACE THAT DECIDES IT. The owner stands at the
     counter himself, so the launch's headcount is zero and both the card's "to open" and the press's hire read the same zero.
     Without this the card kept charging for two heads the press no longer hired: 146,305 to open against 129,825 charged.
     A manager-run launch hires its roster, and a trade too big for one pair of hands hires as before. */
  /* v878 - v690's HARD ZERO GOES. It returned empty roles, zero heads and ZERO ROTA for an owner-run micro counter shop, so the
     owner's own hours vanished from the roster and businessCatalog was left computing them a second time. The shop still hires
     nobody; what changes is that the roster now states the hours the owner actually works, from the one writer. Parent ruling,
     7 Dec 2026 13:35. */
  /* THE OWNER IS THE CREW, FOR A ROW THAT SAYS SO. A counter trade is filed owner-operated: the player stands at the till,
     the trade hires nobody and it opens in the smallest tier its format names. The roster says so here, in the one place both
     the launch card and the press read their heads from, so neither bills a wage the shop will never pay. */
  try { const ownRow = findVentureRow(S, trade); if (ownRow && ownRow.ownerOperated === true && runBy !== 'manager') return { roles: [], heads: 0, rota: ownerRotaMinutes({ mode: mode || 'part_time', runBy }), owner: ownerRotaMinutes({ mode: mode || 'part_time', runBy }) }; } catch (_e) {}
  if (runBy !== 'manager' && microCap && !(sourcedCrew && trade === 'retail_shop' && sourcedCrew.hiresAllowed > 0)) return { roles: [], heads: 0, /* margin rules: retail crew is sized by the sourced per-head figure, not the micro cap (footfall identity made it a counter trade) */ rota: ownerRotaMinutes({ mode: mode || 'part_time', runBy }), owner: ownerRotaMinutes({ mode: mode || 'part_time', runBy }) };
  const itemRoles = (() => {
    /* v804 - THE SAME ALIAS, A SECOND CONSUMER IN THIS FILE. The roles a trade's items are made by decide the order the crew
       is drawn in, and this read the DATA module's catalogue, which carries no alias: for a roastery it returned nothing, so
       the roster was not led by the role its items are made by and opened chef-first while every item it sells is a barista's.
       The parent's ruling on this one, 6 Dec 2026: "nearly harmless" is what the alias looked like on the cafe before it was
       not - a roster that ignores the rule is wrong whether or not the current catalogue makes it visible. */
    const vc = getVentureCatalog(catalogVentureId(trade));
    if (!vc || !Array.isArray(vc.items) || !vc.items.length) return [];
    return [...new Set(vc.items.map(i => itemRoleFor(trade, i.prepRole || 'staff')))];
  })();
  /* the roles the items are made by come first, so a trimmed crew can still produce what the trade sells.
     v828 - AND EACH OF THEM AS MANY TIMES AS THE LIST GIVES IT. This kept one head per item role at the front and pushed
     every repeat behind the trade's other roles, so the work-proportional serving order built below was thrown away and a
     seven-head retail crew still came out one cashier, one sales hand, a technician, a packager, a cleaner and a security
     guard. The list's own order is kept now, which is what makes the serving heads follow the work. */
  const crewFrom = (list, want) => {
    const serving = list.filter(r => itemRoles.includes(r));
    const rest = list.filter(r => !itemRoles.includes(r));
    /* v905 - EVERY ROLE THE ITEMS ARE MADE BY GETS A HEAD BEFORE ANY ROLE GETS A SECOND (parent, 7 Dec 2026). The order below
       is work-proportional, so a small crew was all of the biggest role: a manager-run restaurant at 45 m2 opened with three
       chefs, nobody who could serve a drink, and the catalogue's ledger caps a month at the THINNEST role's hours, so the
       waiter's zero hands zeroed the whole month - 42,039 of takings on the launch card and 0 in the books. The owner's hours
       hid it, because v636 gives them to the role the shop is shortest of; a manager works none, so the shop sold nothing at
       all. The headcount is unchanged: this decides who the heads are, not how many. It is the rule v676bi already states for
       the other path ("the roster keeps a head for every role the trade's own catalogue items are made by"), applied to this
       one. */
    /* v905 - ONLY WHERE NOBODY ELSE COVERS A ROLE. An owner-run shop already has a body for every role: v636 gives his hours to
       the role the shop is shortest of. A managed shop has none, and it was that shop the fault killed. So the cover applies
       to a launch nobody works in, and an owner-run roster is left exactly as it was. */
    const cover = [];
    if (String(runBy || 'self') === 'manager') {
      for (const r of itemRoles) if (serving.includes(r) && cover.length < Math.max(0, want)) cover.push(r);
    }
    if (cover.length) {
      const out = [...cover];
      for (const r of serving) { if (out.length >= Math.max(0, want)) break; out.push(r); }
      for (const r of rest) { if (out.length >= Math.max(0, want)) break; out.push(r); }
      return out.slice(0, Math.max(0, want));
    }
    /* v884 - and the item roles are a priority order, not a floor on the number of bodies: a shop with eight items and two
       skills hires the heads the floor pays for and gives them those skills, it does not hire one head per skill. */
    return [...serving, ...rest].slice(0, Math.max(0, want));
  };
  /* v673 RULING (parent, 4 Dec 2026): PART TIME IS ROTA-PRICED FOR EVERY TRADE, NOT ONLY THE FOOTFALL ONES. A gym or a clinic that
     opens part-time hours opens a counter for 18/40 of the hours, so it hires the coverage rota for those hours and pays it as
     hired (no 18/40 wage factor on top: partTimeWageFactor reads rotaByModeV673). These trades have no per-head door anchor,
     so only the COVERAGE side applies: ceil(2 x open hours / paid hours) + 1, the same judgment figures the footfall rota uses
     (12 h a day, 6 days, 173 paid hours a head, one head for the busiest hour; ESTIMATES, labelled as in the footfall rota). The
     trade's own roles are kept in the order the trade lists them, so the first heads are its core roles. A full-time launch is
     untouched: it still opens on the roster it hired before. */
  if (!FOOTFALL_TRADES.has(trade)) {
    /* v780 - A SHOPFRONT OPENS ON THE HEADS ITS COUNTER NEEDS, not on the length of its role list (shopPayrollV780 above).
       A micro trade keeps the two-head cap, and a part-time shop keeps the part-time coverage below. */
    const shop = shopPayrollV780(trade, country || S.country, monthlyRev);
    if (shop && String(mode || '') !== 'part_time' && roster.length >= 2) {
      /* Phase 2: the counter FTE was sized off reference takings and never moved with the
         floor; the coverage rota for this floor is the floor under it. The sourced-crew
         cap (retail_shop) still binds where it exists. */
      const want = Math.min(microCap ? Math.min(MICRO_HEADS, roster.length) : Math.max(shop.fte, coverageHeadsPhase2),
        sourcedCrew ? sourcedCrew.hiresAllowed : Infinity);
      /* THE FOUR HANDS ARE COUNTER HANDS. The trade's role list opens with a manager and a cleaner, and paying those two
         out of a 45 m2 shop's door is how ten heads became a shop with a bookkeeper: the positions shopPayrollV780 counts
         are people serving and stocking, so the crew is drawn from the trade's counter roles and only falls back to the
         whole list when it names none. */
      const counter = roster.filter(r => SHOP_COUNTER_ROLES_V780.has(String(r || '').toLowerCase()));
      const pool = counter.length ? counter : roster;
      const rolesOut = Array.from({ length: want }, (_, i) => pool[i % pool.length]);
      return { roles: rolesOut, heads: rolesOut.length, rota: 0, shop };
    }
    if (String(mode || '') !== 'part_time' || roster.length < 2) {
      /* Phase 2: a shopfront trade (gym, bookstore kin) opens on its floor's coverage
         rota, not on the length of its role list at every size. Other trades keep
         their roster. Roles cycle when the floor needs more heads than roles named. */
      const shopWant = SHOP_WAGE_TYPES.has(trade) && !microCap ? coverageHeadsPhase2 : roster.length;
      const want = Math.min(microCap ? Math.min(MICRO_HEADS, roster.length) : shopWant,
        sourcedCrew ? sourcedCrew.hiresAllowed : Infinity);
      const base = crewFrom(roster, Math.min(want, roster.length));
      const rolesOut = base.length ? Array.from({ length: want }, (_, i) => base[i % base.length]) : [];
      return { roles: rolesOut, heads: rolesOut.length, rota: 0 };
    }
    const coverage = coverageHeadsPhase2;
    /* v822 - THE COVERAGE ROTA READS THE CREW CAP TOO. This branch had no cap at all, which is how a part-time gym opened with
       three hires against a full-time gym's two: the coverage figure says how many heads keep the counter open for part-time
       hours, and the cap says how many heads the floor's takings can pay for. The roster is the smaller of the two. A launch
       the cap says one head runs (the owner) hires nobody, exactly as the full-time path does. */
    /* Integration: a large practice floor's coverage figure can exceed the whole roster,
       so part-time hired the full roster. Part-time is the roster scaled by its hours too. */
    const byMode = microCap ? Math.min(MICRO_HEADS, roster.length)
      : (SHOP_WAGE_TYPES.has(trade) ? coverage
        : Math.min(roster.length, coverage, Math.ceil(roster.length * OWNER_PART_TIME_HOURS / OWNER_FULL_TIME_HOURS)));
    const keep = Math.max(0, Math.min(byMode, sourcedCrew ? sourcedCrew.hiresAllowed : Infinity));
    if (!keep) return { roles: [], heads: 0, rota: 0 };
    const basePt = crewFrom(roster, Math.min(keep, roster.length));
    const rolesOut = basePt.length ? Array.from({ length: keep }, (_, i) => basePt[i % basePt.length]) : [];
    return { roles: rolesOut, heads: rolesOut.length, rota: 0 };
  }
  const rota = referenceRotaFor(trade, Number(areaM2) || REFERENCE_ROTA_AREA);
  const core = roster.length ? roster : ['Staff member'];
  /* v828 - THE CREW IS THE WORK BEFORE IT IS THE ROLE LIST. The opening crew was the trade's staff role list cycled, so a
     retail shop's third head was a technician, the fourth a packager and the fifth a cleaner while ONE cashier made six of
     its eight items. Measured on the v827 tree, Egypt retail: the counter could serve 24,991 items a month at two heads and
     the same 24,991 at ten, so the third through tenth heads added wages and no serving capacity, and the rush on that one
     cashier trimmed the 500 and 750 m2 door to the same 21,958 items - 881,204 of takings on both floors while the frontage
     brought 28,175 and 43,070. A trade's work is its catalogue: each item names the role that makes it and carries its own
     minutes, so the serving heads are now allocated to those roles in proportion to the work they carry, and the trade's
     other roles (cleaner, security, packager) follow after them. The headcount is unchanged - this decides who the heads
     are, not how many. */
  const servingOrder = (() => {
    const vc = getVentureCatalog(catalogVentureId(trade));
    if (!vc || !Array.isArray(vc.items) || !vc.items.length) return [];
    const work = new Map();
    for (const it of vc.items) {
      const role = itemRoleFor(trade, it.prepRole || 'staff');
      const w = Math.max(0.01, Number(it.baselineUnitsPerMonth) || 1) * Math.max(0.01, itemLoadMinutes(it));
      work.set(role, (work.get(role) || 0) + w);
    }
    const pairs = [...work.entries()].sort((a, b) => b[1] - a[1]);
    if (!pairs.length) return [];
    const heads = new Map(pairs.map(([r]) => [r, 0]));
    const out = [];
    for (let k = 0; k < Math.max(0, rota); k++) {
      let pick = pairs[0][0];
      let best = -1;
      for (const [role, w] of pairs) {
        const score = w / (heads.get(role) + 1);
        if (score > best) { best = score; pick = role; }
      }
      heads.set(pick, heads.get(pick) + 1);
      out.push(pick);
    }
    return out;
  })();
  const full = servingOrder.length >= 2
    ? [...servingOrder, ...Array.from({ length: Math.max(0, rota) }, (_, i) => core[i % core.length])]
    : Array.from({ length: Math.max(0, rota) }, (_, i) => core[i % core.length]);
  if (full.length < 2) return { roles: full, heads: full.length, rota };
  /* the larger of the work the door brings and the hours the counter is open, plus no margin (the peak head is already in
     the coverage figure; measured at 45 m2, three heads net more than four or five because the door is the shop's demand) */
  /* v664 - A PART-TIME SHOP OPENS PART-TIME HOURS, SO ITS COUNTER NEEDS A PART-TIME ROTA. Parent ruling, 4 Dec 2026: part
     time means fewer owner hours, which means shorter opening hours, a smaller rota and a smaller wage bill; a part-time shop
     keeping the full five-head rota while half the custom comes through the front loses money by construction and will not
     ship. The owner's part-time week is 18 hours against a 40-hour full week (businessCapacity.js), so a part-time counter is
     open for 18/40 of the hours and its coverage need is 18/40 of the full-time figure. The workload side already knows the
     smaller door, so the rota is the larger of the two as before. */
  const anchor = anchoredShopMonthlyDemand(country || S.country, S.year, trade, Number(areaM2) || REFERENCE_ROTA_AREA);
  const cap = launchRotaCapacity(S, trade, full);
  if (!cap || !(cap.price > 0) || !(anchor > 0)) {
    /* v798 - the sourced crew cap applies here too: a launch whose rota cannot be priced used to open on the trade's whole
       reference rota whatever the floor could take, which is the overstaffing this commit exists to stop. */
    const keep = sourcedCrew ? Math.max(0, Math.min(full.length, sourcedCrew.hiresAllowed)) : full.length;
    const rolesOut = keep > 0 ? crewFrom(full, keep) : [];
    return { roles: rolesOut, heads: rolesOut.length, rota };
  }
  /* v9xx - THE WORKLOAD IS THE TRADE'S OWN, NOT A THREE-MINUTE TICKET. itemsPerPerson() with no argument is the counter figure
     (3,460 units a head at 3 minutes an item), which is right for a cafe and wrong for a trade whose items take longer: a
     restaurant's and a salon's service is many minutes a head, so a crew sized on the counter figure came out at one and the
     month lost half its takings to service. The mix load is the same arithmetic businessCatalog's own service cap uses
     (weights over loads from the trade's catalogue), so the door's heads and the month's capacity count the same thing. */
  const mixLoadForCrew = (() => {
    const vc = getVentureCatalog(catalogVentureId(trade));
    if (!vc || !Array.isArray(vc.items) || !vc.items.length) return null;
    const wsum = vc.items.reduce((a, i2) => a + Math.max(0.01, Number(i2.baselineUnitsPerMonth) || 1), 0) || 1;
    const load = vc.items.reduce((a, i2) => a + Math.max(0.01, Number(i2.baselineUnitsPerMonth) || 1) * Math.max(0.01, itemLoadMinutes(i2)), 0) / wsum;
    return load > 0 ? load : null;
  })();
  /* Weak-area slice A: the crew is sized at the same throughput the month caps at - an item costs at
     least SERVICE.minutesPerPoint of staff time all-in, so a light prep mix does not let two heads
     serve an eight-head door (businessCatalog capLoad). Sizing the roster on the prep load alone
     hired the smaller crew and then the month's cap turned the door away. */
  const perHeadUnits = mixLoadForCrew ? itemsPerPerson(Math.max(mixLoadForCrew, SERVICE.minutesPerPoint), trade) : itemsPerPerson();
  /* THE DOOR'S HEADS ON THE TRADE'S OWN FIGURE, AND ON THE OLD COUNTER FIGURE BESIDE IT. The old arithmetic (3,460 units a
     head) is kept because it is what decided whether the team or the door was the limit, and a shop the team limits must hire
     exactly what it hired before this change. */
  const workloadHeadsOld = Math.ceil((anchor / cap.price) / itemsPerPerson());
  const workloadHeads = Math.ceil((anchor / cap.price) / Math.max(1, perHeadUnits));
  const coverageHeads = coverageHeadsPhase2;
  /* v827 - THE SOURCED FIGURE IS THE CREW, NOT A CEILING OVER IT. v798 took the smaller of the reference rota and the
     sourced crew, so at 250 m2 the coverage rota's four heads beat the sourced five and the shop opened one head short of
     what its own takings pay for. The rota was never a sourced figure; it was a stand-in. A shop opening bigger than its
     reference rota says is correct when its takings pay for it. A trade with no sourced figure keeps the rota it had. */
  /* v9xx - THE LAUNCH CREW IS WHAT THE DOOR FEEDS. Muse's ruling, 11 Dec 2026: a lesson only teaches if the player chose the
     mistake, and full-time paying for heads that serve nobody hands them a worse shop for picking the normal option, which
     reads as a bug rather than a trade-off. The crew was the larger of the door's workload and the counter's opening-hours
     coverage, so a 45 m2 cafe opened with four heads against a door that needs one: measured Egypt 2025 seed 5, cafe and
     roastery took 176,050 either way with limit "people", full time paying 31,316 of wages for a net of 14,739 against part
     time's 15,658 and 26,772 - the extra heads bought nothing and the shop was worse for opening longer. The launch now hires
     the door's own workload, and hiring above it stays exactly as it was: that is the player's choice to make and its cost
     is then theirs. Coverage keeps its place where the door cannot be priced (the branch above), and a bigger floor still
     hires more, because the door's units grow with the floor. */
  /* THE COUNTER KEEPS TWO HANDS. The door's workload can be one head, and one head is the owner standing there for every hour
     the shop is open - a counter with nobody behind it the moment he sleeps. Two is the floor a counter trade opens on: the
     owner in one place and one hand he can leave it to. It is also the number the card was already paying for the second of
     its two spare heads (Egypt 2025, cafe at 45 m2: four heads at 31,316 of wages, two of them worth 15,658 that changed no
     figure at all). */
  const counterFloor = ['cafe','restaurant','bakery','roastery_chain','salon','barber','gym','retail','retail_shop','bookstore','supermarket','fruit_stall'].includes(trade) ? 2 : 1;
  /* THE TEAM-LIMITED CASE IS UNTOUCHED. Where the door's workload is at least the coverage the counter needs, the crew the old
     rule sized (the larger of the two) is the crew this one keeps, head for head: those shops hire exactly what they hired
     before this change. The trim only reaches a shop whose door asks for fewer hands than the counter's opening hours do, which
     is the shop that was paying for heads that served nobody. */
  const oldWant = Math.max(1, Math.min(full.length, microCap ? MICRO_HEADS : Math.max(workloadHeadsOld, coverageHeads)));
  /* THE TWO TRADES THE BRIEF NAMES, AND NO OTHERS. The over-hire is the cafe's and the roastery's: at 45 m2 the month settles
     with the door as its limit ("people") and the crew it opened with could serve six times what the street brought, so the
     extra hands were wages and nothing else. Every other trade keeps the roster it hired before this change, head for head,
     which is what the measurement in the commit shows: only these two rows move. Widening it later means proving, trade by
     trade, that the door is what limits that trade's month. */
  const doorSizedCrew = trade === 'cafe' || trade === 'roastery_chain';
  const want = sourcedCrew
    ? Math.max(1, Math.min(full.length, sourcedCrew.hiresAllowed))
    : (doorSizedCrew ? Math.max(counterFloor, Math.min(full.length, workloadHeads)) : oldWant);
  const rolesOut = crewFrom(full, want);
  return { roles: rolesOut, heads: rolesOut.length, rota };
}

export function launchRotaCapacity(S, typeId, roles) {
  /* v803 - THE ALIAS IS PART OF THE TRADE, AND THIS LOOKUP DID NOT READ IT. A roastery is a cafe that roasts (v557): its item
     list, its prices and its roles all come from the cafe through CATALOG_ALIAS in businessCatalog.js, and every other
     catalogue consumer goes through catalogVentureId. This function read the DATA module's getVentureCatalog directly, which
     has no alias, so for a roastery it returned null here, and the caller read that as "no capacity": rotaUnits 0, stockUnits
     0, the opening stock plan fell back to the catalogue's baseline mix, and the shop opened with a sixth of what its own
     door wanted. Measured USA 2026: launchRotaCapacity('cafe', ['barista','waiter','cleaner']) gave 5,916 units and a 3.82
     price; the same call for 'roastery_chain' gave {} and {} for ['chef','barista','cashier'] as well. The roastery then
     opened with 2,951 units against a door wanting 18,741, sold 2,505 and read "stock" as its limiter for ever. */
  const vc = getVentureCatalog(catalogVentureId(typeId));
  if (!vc || !Array.isArray(vc.items) || !vc.items.length) return null;
  const items = vc.items.map(i => ({ load: itemLoadMinutes(i), weight: Math.max(0.01, Number(i.baselineUnitsPerMonth) || 1), role: itemRoleFor(typeId, i.prepRole || 'staff'), price: catalogLocalPrice(S, i.priceUsd2026, typeId), cost: catalogLocalPrice(S, i.unitCostUsd2026, typeId) }));
  const wsum = items.reduce((a, x) => a + x.weight, 0) || 1;
  let cap = Infinity;
  for (const role of [...new Set(items.map(i => i.role))]) {
    const mine = items.filter(i => i.role === role);
    const roleLoad = mine.reduce((a, x) => a + x.weight * x.load, 0) / Math.max(0.01, mine.reduce((a, x) => a + x.weight, 0));
    const heads = (roles || []).filter(r => r === role).length;
    if (!heads) { cap = 0; continue; }
    cap = Math.min(cap, heads * SERVICE.minutesPerMonth / Math.max(0.01, roleLoad));
  }
  const price = items.reduce((a, x) => a + x.weight * x.price, 0) / wsum;
  const cost = items.reduce((a, x) => a + x.weight * x.cost, 0) / wsum;
  /* what one more person on the bottleneck adds, so a district row can say how many people its door takes */
  const perHead = (() => {
    let worst = null;
    for (const role of [...new Set(items.map(i => i.role))]) {
      const mine = items.filter(i => i.role === role);
      const roleLoad = mine.reduce((a, x) => a + x.weight * x.load, 0) / Math.max(0.01, mine.reduce((a, x) => a + x.weight, 0));
      const one = SERVICE.minutesPerMonth / Math.max(0.01, roleLoad);
      if (worst === null || one < worst) worst = one;
    }
    return Math.round(worst || 0);
  })();
  return { unitsMonth: Math.max(0, Math.round(cap)), price: Math.round(price * 100) / 100, cost: Math.round(cost * 100) / 100, perHead, roles: [...new Set(items.map(i => i.role))].length };
}

/* v676bk - THE UNIT A TRADE'S CATALOGUE COST WAS MODELLED AGAINST. The venture catalogue states one monthly cost for a trade,
   and that figure was written for the floor the trade used to open in: its small shop (a footfall trade), or the first rung
   of its own ladder (a clinic's consulting room, a builder's yard). The settled month reads this unit to keep the trade's
   modelled cost at the size it was modelled for, and prices only the difference on the floor the business really has. */
export function catalogReferenceUnit(S, typeId, cityOverride = null) {
  const city = cityOverride || S.city;
  const ladder = (listCommercialPremises(S, city, S.country, S.country, { typeId, city, country: S.country, figuresCurrency: S.country }) || []).filter(u => u.kind === 'rented');
  if (!ladder.length) return null;
  return FOOTFALL_TRADES.has(String(typeId)) ? (ladder.find(u => u.sizeKey === 'small') || ladder[0]) : ladder[0];
}

/* v676bj - ONE PLACE DECIDES WHICH UNIT A TRADE OPENS IN, AND THE CARD AND THE PRESS BOTH READ IT. The ladder is ordered by
   family and size, so the card quoted the first rung (a 45 m2 shop at 39,645) while the stall family holds a 6 m2 market
   stall at 5,286: 108 per cent of a fruit stall's takings in rent, against 14 per cent in the unit it can trade from. A
   trade is now quoted its own cheapest legal unit: the families that NAME it (a shop, a stall, an office, a yard), with
   storage left out because its rungs carry no level cap and no trade opens in a shutter. A trade no family names opens in
   a shop, which is what every trade without a ladder of its own did before, and a footfall trade keeps its small shop: the
   stall family is a pitch for a market seller, never the address of a practice (v664 already refused a law firm a 6 m2
   stall at a 37.5 per cent margin). Nothing changes for a trade with one legal unit. */
/* v868 - NO STREET PICKED IS ONE STREET, EVERYWHERE. The card resolved a default street for the note, but the quote, the unit
   and every caller that passed no district still priced the catalogue's default unit: on his save the card named Nasr City at
   1,575 while launchDistrictQuote(S,'cafe',null) returned rent 2,655 and the start row quoted 45,765 for the same "no street
   picked". One resolver now, read by the quote, the unit and the card, so "no street picked" means the first street the card
   lists - the same row the street list prints first. A trade with no rows keeps null and falls back as before. */
/* Phase 1 business truth: the launch door is priced through the same anchor the settled month reads (through the
   catalogue alias, so retail_shop reads the retail anchor), never the catchment alone. A trade with no anchor
   keeps its catchment door, capped by the same street ceiling in demandChain. */
const _launchDoorAnchorCache = new Map();
function launchDoorAnchor(S, typeId, doorType, country, ticket, areaM2 = null) {
  const area = Number(areaM2) > 0 ? Number(areaM2) : REFERENCE_ROTA_AREA;
  const key = [country, S.year, typeId, doorType, area, Math.round(Number(ticket) || 0)].join('|');
  if (_launchDoorAnchorCache.has(key)) return _launchDoorAnchorCache.get(key);
  const anchorRev = Math.max(0, Number(anchoredShopMonthlyDemand(country, S.year, doorType, area)) || 0);
  let out = null;
  if (anchorRev > 0) {
    const roles = [...new Set(staffRolesForType(typeId) || [])].filter(r => r && r !== 'manager');
    const rota = launchRotaCapacity(S, typeId, roles);
    const avgPrice = rota && Number(rota.price) > 0 ? Number(rota.price) : Number(ticket) || 0;
    if (avgPrice > 0) out = anchoredDoor({ anchorMonthlyRevenue: anchorRev, avgItemPrice: avgPrice, country });
  }
  if (_launchDoorAnchorCache.size > 200) _launchDoorAnchorCache.clear();
  _launchDoorAnchorCache.set(key, out);
  return out;
}
export function defaultLaunchStreet(S, typeId, cityOverride = null) {
  try {
    const city = cityOverride || S.city;
    const country = S.country;
    const doorType = stockCatalogIdFor(typeId) || catalogVentureId(typeId);
    const ticket = shopTicketLocal(S, { typeId: doorType, city, country, figuresCurrency: country });
    let rows = districtDoorTable(S, { typeId: doorType, city, country, ticketLocal: ticket, anchor: launchDoorAnchor(S, typeId, doorType, country, ticket) }) || [];
    rows = rows.filter(r => r && r.district && !DISTRICTS_NOT_ON_CARD.includes(r.district) && (Number(r.paidMonth) || 0) > 0);
    return rows[0] ? String(rows[0].district) : null;
  } catch (_e) { return null; }
}
const _launchUnitCache = new Map();
export function launchUnitFor(S, typeId, district = null, cityOverride = null, niche = undefined) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  return memoisedPricing(_launchUnitCache, [S, typeId, district, cityOverride, niche === undefined ? null : niche],
    () => launchUnitForUncached(S, typeId, district, cityOverride, niche));
}
function launchUnitForUncached(S, typeId, district = null, cityOverride = null, niche = undefined) {
  const city = cityOverride || S.city;
  const country = S.country;
  /* a unit asked for with no street is the unit on the street the card names (v868) */
  const street = district || defaultLaunchStreet(S, typeId, city);
  const units = (listCommercialPremises(S, city, country, country, { typeId, city, country, figuresCurrency: country, ...(niche === undefined ? {} : { enterprise: { niche } }) }, street || null) || []).filter(u => u.kind === 'rented');
  if (!units.length) return null;
  const id = String(typeId || '');
  let pool;
  if (FOOTFALL_TRADES.has(id)) {
    /* The stall exclusion above is about the pitch, not about every other format the data names for
       the trade: retail is named in the household-goods family (v750/v826 gave it the 250/500/750
       rungs), and a shop-only pool left Egypt's retail with one 45 m2 rung whose ceiling holds three
       of the four heads its crew asks for, so the trade could not open at all while the card's own
       unit list offered floors that hold it. Named families, stall and storage aside. */
    const named = UNIT_FAMILIES.filter(f => f.id !== 'storage' && f.id !== 'stall' && Array.isArray(f.for) && f.for.includes(id)).map(f => f.id);
    pool = named.length ? units.filter(u => named.includes(u.family)) : units.filter(u => u.family === 'shop');
  } else {
    const named = UNIT_FAMILIES.filter(f => f.id !== 'storage' && Array.isArray(f.for) && f.for.includes(id)).map(f => f.id);
    pool = named.length ? units.filter(u => named.includes(u.family)) : units.filter(u => u.family === 'shop');
  }
  /* v699 - THE PRACTICE FLOOR IS THE UNIT A LICENSED PRACTICE OPENS IN. It is not the cheapest office rung (that is a 30 m2
     consulting room, which is a first practice's room and not a nine-lawyer firm's floor), so it is chosen by name. */
  const list = pool.length ? pool : units;
  const byRent = arr => arr.slice().sort((a, b) => (Number(a.monthlyRentLocal) || 0) - (Number(b.monthlyRentLocal) || 0)
    || (Number(a.areaM2) || 0) - (Number(b.areaM2) || 0));
  /* v880 - THE DEFAULT UNIT HOLDS THE TRADE. A launch used to open on the cheapest rung its families name, whatever that floor
     could hold: measured Japan 2026, a retail shop opened on a 45 m2 shop whose own staff ceiling is three heads while its
     counter asked for four, so the card quoted a payroll the floor would never pay; measured USA 2025, a law firm opened on a
     6 m2 office that holds two heads while its roster is three. Both are the same fault - a default chosen by price, not by
     whether the shop fits - so the default is the smallest rung that holds the crew the trade's own roster asks for, and a
     trade with no rung big enough opens nowhere and says so rather than opening somewhere wrong.
     THE CREW IS DERIVED, NOT TYPED: it is the roster launchOpeningRoster returns for the trade with no floor named (so nothing
     is trimmed), and the ceiling is the one the hire itself enforces (businessStaff.staffCeilingV829), so a new trade gets the
     right default without anyone remembering a number for it. */
  /* Stability: a non-converged retail brief is a small shop. Where the country has no sourced/estimated
     shop-volume rate, takings are the flat niche figure and do not grow with the floor, so sizing the
     default unit for the six-head household roster forced a 180 m2 lease (India: 115,200 INR/month rent
     on flat takings, margin -9.5%) for a three-head production crew. Same rule as the non-household
     briefs: asked crew is the production crew, so the shop opens on the 45 m2 rung it can pay for.
     Converged countries (egy/gbr/usa/deu) keep the household roster and floor. */
  const smallRetailCrew = id === 'enterprise_retail' && (Number(niche) > 0 || itemsPerSqmPerDayFor(country).kind === 'unsourced');
  /* THE OWNER IS THE CREW. An owner-operated row hires nobody, so there is no crew for a floor to hold and the
     default unit is the smallest rung its families name: a phone counter opens in a kiosk, not in the 45 square
     metre shop the crew rule would demand for a trade that has no crew. Every other trade keeps the crew rule. */
  let ownerRunsIt = false;
  try { const ownRow = findVentureRow(S, id); ownerRunsIt = !!(ownRow && ownRow.ownerOperated); } catch (_e) { ownerRunsIt = false; }
  let crewV880 = 0;
  let pricedV880 = null;
  if (!launchCrewState.busy) {
    launchCrewState.busy = true;
    try {
      /* the crew is the one the card quotes: the launch's own priced figures, no floor named so nothing is trimmed */
      try { const row = findVentureRow(S, id); if (row) pricedV880 = evaluateBusinessLaunchLight(S, row, 'full_time'); } catch (_e) { pricedV880 = null; }
      const r = launchOpeningRosterAskedV880(S, id, { country, mode: 'full_time',
        monthlyRev: pricedV880 ? pricedV880.revLocal : null, capitalInvested: pricedV880 ? pricedV880.capitalLocal : null });
      crewV880 = ownerRunsIt ? 0 : smallRetailCrew ? 3 : (Array.isArray(r && r.roles) ? r.roles.length : 0);
    } catch (_e) { crewV880 = 0; } finally { launchCrewState.busy = false; }
  }
  const holdsCrewV880 = u => {
    const area = Number(u.areaM2);
    if (!(area > 0)) return false;
    let asked = 0;
    try {
      const r = launchOpeningRosterAskedV880(S, id, { areaM2: area, country, mode: 'full_time',
        monthlyRev: pricedV880 ? pricedV880.revLocal : null, capitalInvested: pricedV880 ? pricedV880.capitalLocal : null });
      asked = smallRetailCrew ? 3 : (Array.isArray(r && r.roles) ? r.roles.length : 0);
    } catch (_e) { asked = 0; }
    if (!(asked > 0)) return false;
    return staffCeilingV829({ typeId: id, premises: { kind: 'rented', areaM2: area } }) >= asked;
  };
  /* Margin rules: a retail shop opens in the neighbourhood format (250 m2), not the chain floor. Its crew is sized
     from the floor's own sales anchor, so asking which floor holds that crew is circular and always picked 750 m2
     in Egypt (32 heads, 5.7m EGP anchor). Bigger floors stay a player choice; the roster trims to the floor ceiling. */
  if (id === 'retail_shop') return list.slice().sort((a, b) => (Number(a.areaM2) || 0) - (Number(b.areaM2) || 0))[0] || null;
  const fitting = crewV880 > 0 ? byRent(list).filter(holdsCrewV880) : byRent(list);
  if (!fitting.length) return null;
  /* v699's practice floor is kept where it can hold the crew: a practice opens in a practice, not in a consulting room */
  const practiceUnit = fitting.find(u => u.family === 'practice');
  if (practiceUnit) return practiceUnit;
  return fitting[0] || null;
}
const _launchDistrictQuoteCache = new Map();
export function launchDistrictQuote(S, typeId, district = null, cityOverride = null, mode = null, unitId = null) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  return memoisedPricing(_launchDistrictQuoteCache, [S, typeId, district, cityOverride, mode, unitId],
    () => launchDistrictQuoteUncached(S, typeId, district, cityOverride, mode, unitId));
}
function launchDistrictQuoteUncached(S, typeId, district = null, cityOverride = null, mode = null, unitId = null) {
  const city = cityOverride || S.city;
  const country = S.country;
  /* v882 - NO UNIT, NO MONTH. When no rung of the trade's own ladder holds the crew its counter brings, launchUnitFor answers
     null and the press refuses the launch in words. The card kept quoting it anyway: this function fell through to the street's
     first unit and printed a rent, a payroll and a month for a shop that cannot open (measured USA 2026, enterprise retail: the
     press refuses it, the card printed 112,489 to open against 17,178 before the default-unit rule). A card that prices a trade
     the press will not open is the same fault as a card that quotes a payroll the floor will not pay, so the quote answers
     nothing here and the card says so in the sentence the press already uses. */
  let holdsV882 = true;
  try { holdsV882 = !!launchUnitFor(S, typeId, null, city); } catch (_e) { holdsV882 = true; }
  if (!holdsV882) return null;
  /* v856 - the ticket is read through the same alias: a trade with no catalogue of its own priced every street at zero. */
  const bizLike = { typeId: stockCatalogIdFor(typeId) || catalogVentureId(typeId), city, country, figuresCurrency: country };
  const ticket = shopTicketLocal(S, bizLike);
  /* v856 - A TRADE WITH NO CATALOGUE OF ITS OWN READS THE DOOR THROUGH ITS ALIAS. retail_shop is the game's retail venture id
     and it is in NO_CATALOG_VENTURE_IDS, so launchRotaCapacity returned null and the door table returned no rows for it: the
     retail card came back ok:false with nothing to print, fell through to the "No street picked" note, and that note priced a
     default unit and called it the dearest street in the city - a choice the card did not offer. The stock and the rota already
     read retail_shop through the catalogue alias (STOCK_CATALOG_ALIAS); the door reads it the same way now. */
  const doorType = stockCatalogIdFor(typeId) || catalogVentureId(typeId);
  let rows = [];
  try { rows = districtDoorTable(S, { typeId: doorType, city, country, ticketLocal: ticket, anchor: launchDoorAnchor(S, typeId, doorType, country, ticket) }) || []; } catch (e) { rows = []; }
  rows = rows.filter(r => r && r.district && !DISTRICTS_NOT_ON_CARD.includes(r.district) && (Number(r.paidMonth) || 0) > 0);
  /* v868 - A QUOTE WITH NO STREET PICKED IS THE QUOTE FOR THE STREET THE CARD NAMES. It priced the catalogue's default unit
     (45,765 on his save) while the card named Nasr City at 27,450, so the note and the quote disagreed about the same words.
     The street is resolved from these same rows, first row first, exactly as defaultLaunchStreet does. */
  const street = district || (rows[0] ? String(rows[0].district) : null);
  /* v561 - ONE UNIT, ONE RENT. The card priced the unit at the city's base rent while the premises desk priced the same
     unit on the street it stands on, so the card said 2,110 and the desk said 3,195 for one unit and the month charged the
     card's figure. The card prices the unit at the district it is quoting, which is the figure the month will charge. */
  const units = listCommercialPremises(S, city, country, country, bizLike, street || null).filter(u => u.kind === 'rented');
  /* THE ROW'S RENT IS THE RENT OF THE UNIT ON THAT ROW'S STREET. One unit was resolved for the street the card names and that
     one rent was then printed on every row, so the district list showed 152,500 on all four Cairo streets while the month, built
     on the street it was asked for, charged 241,750 on Mohandessin, 164,500 on Heliopolis and 153,750 on Maadi - three of four
     rows disagreeing with their own month about the same lease. The unit and its rent are resolved per row through the one
     accessor the card already uses (launchUnitFor), so the figure on the row is the figure the month charges. */
  const unitOnStreet = (name) => {
    const u = launchUnitFor(S, typeId, name || null, city);
    if (u) return u;
    const list = listCommercialPremises(S, city, country, country, bizLike, name || null).filter(x => x.kind === 'rented');
    return list[0] || null;
  };
  /* v888 - THE UNIT THE PLAYER PICKED IS THE UNIT THE CARD PRICES. Until now the only thing a launch could choose was the
     street, and launchUnitFor answered the unit for it: for a footfall trade that is the smallest shop rung that holds the
     crew, and because the crew is area-blind that was always the 250 m2, so the 500 and the 750 the street rents were priced
     nowhere and openable only by moving a shop that already trades. A unit id asked for here is resolved on the same street's
     list and priced instead; anything else - no id, an id that street does not rent - falls back to launchUnitFor exactly as
     before, so a player who does not care gets the shop he always got. */
  let chosenUnit = unitId ? (units.find(u => String(u.unitId) === String(unitId)) || null) : null;
  if (unitId && !chosenUnit) { try { chosenUnit = listCommercialPremises(S, city, country, country, { city, country, figuresCurrency: country }, street || null).find(u => String(u.unitId) === String(unitId)) || null; } catch (_e) { chosenUnit = null; } } /* a picked legacy unit resolves even if it is not this trade's default format */
  const unit = chosenUnit || unitOnStreet(street) || units[0] || null;
  const rent = Math.round(Number(unit && unit.monthlyRentLocal) || 0);
  /* the door rows are re-priced on the picked unit's own floor, the floor the settled month reads its anchor on;
     at the reference floor the first rows already are that price */
  if (unit && Number(unit.areaM2) > 0 && Number(unit.areaM2) !== REFERENCE_ROTA_AREA) {
    try {
      const anchored = districtDoorTable(S, { typeId: doorType, city, country, ticketLocal: ticket, areaM2: unit.areaM2, anchor: launchDoorAnchor(S, typeId, doorType, country, ticket, unit.areaM2) }) || [];
      const kept = anchored.filter(r => r && r.district && !DISTRICTS_NOT_ON_CARD.includes(r.district) && (Number(r.paidMonth) || 0) > 0);
      if (kept.length) rows = kept;
    } catch (e) { /* keep the reference-area rows */ }
  }
  /* The manager is not on this payroll: he runs it himself, or he hires one and pays that man's own wage. */
  /* v664 - THE PAYROLL IS THE LAUNCH'S OWN ROSTER, from the one function that decides it (launchOpeningRoster), so the card's
     "to open" is the wage bill the press actually charges. It used to sum every role the trade hires. */
  const roles = [...new Set(staffRolesForType(typeId) || [])].filter(r => r && r !== 'manager');
  /* the card sizes the crew with the launch's own priced figures, so its "to open" bill is the press's own bill */
  let cardPriced = null;
  try { const row = findVentureRow(S, typeId); if (row) cardPriced = evaluateBusinessLaunchLight(S, row, mode || 'full_time'); } catch (e) { cardPriced = null; }
  /* v9xx - THE DISTRICT ROWS HIRE THE SAME CREW THE PRESS HIRES. This call passed no runBy and neither of the two rota flags, so it
     priced the owner-run coverage roster (four heads at 45 m2) in all three ways, while the press hires the trade's reference rota
     less the head the owner or the manager fills. Measured on this build, Cairo bookshop 2025: the district row quoted a payroll of
     42,848 and a first month of -22,088 where the press hired two heads for 21,424 and settled -3,566. The rows are the owner-run
     quote, so they carry the owner-run flags; the manager's own wage is not in them, because no manager has been chosen when the
     district list is drawn and his row carries the figure once he is. */
  const launchRolesForCard = launchOpeningRoster(S, typeId, { areaM2: unit && unit.areaM2, country, mode, floorTrim: true,
    runBy: 'self', ownerInRota: true,
    monthlyRev: cardPriced ? cardPriced.revLocal : null, capitalInvested: cardPriced ? cardPriced.capitalLocal : null });
  /* v780 - THE CARD PAYS THE WAGE THE PRESS PAYS: a shopfront launch is on the FTE rota and its counter on the sourced
     retail wage, so the card's wage bill carries the same flag the business will be created with. */
  const cardBiz = { ...bizLike, shopPayrollV780: !!launchRolesForCard.shop };
  const payroll = launchRolesForCard.roles.filter(r => r && r !== 'manager').reduce((n, r) => n + Math.round(Number(roleWageLocal(S, r, country, cardBiz)) || 0), 0);
  /* Every row is priced the same way the month section is: the street's opening share, the rota's cap, the goods, the rent
     and the running costs. A row that printed only takings less rent and wages put a bigger number on the district list than
     the month below it, which is the same defect on two lines of one card. */
  const rota = launchRotaCapacity(S, typeId, roles);
  /* v676bk - THE CARD'S BILL IS PRICED ON THE UNIT'S OWN FLOOR. This call dropped the unit's area, so premisesSize fell back to
     the label's default - 12 m2 for anything called a stall - and the running costs the district rows subtract were priced on a
     floor twice the one being quoted. The unit's own area is passed now, as the settled month always had. */
  const unitLike = { kind: 'rented', label: unit ? unit.label : '', areaM2: unit ? unit.areaM2 : undefined, monthlyRentLocal: rent, conditionPct: 90 };
  const priced = rows.map(r => {
    const door = Math.round(Number(r.paidMonth) || 0);
    /* each row at its own street's unit and rent, the same way the month is charged there */
    const rowUnit = String(r.district) === String(street) ? unit : unitOnStreet(r.district);
    const rowRent = Math.round(Number(rowUnit && rowUnit.monthlyRentLocal) || 0);
    /* v9xx - ONE PRICER FOR THE FIRST MONTH: THE ROW IS THE MONTH THE PRESS SETTLES. The row used to do its own arithmetic - the
       door times its own opening share, goods capped by the rota, the overheads on top - and by this build that arithmetic had
       drifted from the settlement in three places at once: it applied a 50 per cent opening share where the settled first month
       took 59.8 per cent of the same door, it capped goods by the rota's units so they read 59.8 per cent of its own takings where
       the month charges the filed margin, and it priced the owner-run coverage roster of four heads where the press hires the
       rota less one. Measured, Cairo bookshop 2025, myself full-time: row -22,088 against a settled -3,566, then -664 after the
       roster was put right, and neither number was the month he gets. Two formulas for one month is the fault, so the row now
       reads the first month from launchMonthPreview, the same function the press and the way rows are priced from, given this
       district's door. The row's own arithmetic stays only as a fallback for a trade the preview cannot build. */
    let quote = null;
    try {
      /* THE ROW CARRIES THE SAME OPTIONS THE BUTTON CARRIES, AND NOT ONE MORE. This passed the street's unit id as well, so the
         row priced a named unit while the button carries no unit and the press opens the street's own default one: measured Cairo
         bookshop 2025, Nasr City, the row priced rent 21,202 against the 24,030 the button's shop is charged, and its net read
         15,428 against a settled -8,078 - the takings, goods and payroll agreed to the pound and the month still did not, because
         the two were quoting two doors. The district is the whole of what the row is given, which is the whole of what the button
         carries, so the row and the press open the same shop. */
      quote = launchMonthPreview(S, findVentureRow(S, typeId), {
        district: r.district,
        mode: mode || 'full_time',
        runBy: 'self'
      });
    } catch (_) { quote = null; }
    if (quote && Number.isFinite(Number(quote.revenue))) {
      const qPayroll = Math.round(Number(quote.wages) || 0);
      const qRent = Math.round(Number(quote.rent) || 0);
      const qGoods = Math.round(Number(quote.goods) || 0);
      const qNet = Math.round(Number(quote.net) || 0);
      return { district: r.district, takings: door, visits: Math.round(Number(r.visitsDay) || 0), rent: qRent || rowRent, payroll: qPayroll,
        after: door - rowRent - qPayroll,
        firstMonth: Math.round(Number(quote.revenue) || 0), firstGoods: qGoods,
        running: Math.round(Number(quote.costs) || 0) - qPayroll - qRent - qGoods,
        net: qNet };
    }
    const doorFirst = Math.round(door * OPENING_RAMP.firstShare);
    const rotaFirst = rota ? Math.round(rota.unitsMonth * rota.price) : null;
    const first = rotaFirst === null ? doorFirst : Math.min(doorFirst, rotaFirst);
    const goods = rota ? Math.round(Math.min(rota.unitsMonth, first / Math.max(0.01, rota.price)) * rota.cost) : 0;
    const rowUnitLike = rowUnit
      ? { kind: 'rented', label: rowUnit.label, areaM2: rowUnit.areaM2, monthlyRentLocal: rowRent, conditionPct: 90 }
      : { ...unitLike, monthlyRentLocal: rowRent };
    let run = 0;
    try { run = businessOverheads(S, { premises: rowUnitLike, typeId, overheadsLocalV1: true }, { takings: first, goods }).total; } catch (e) { run = 0; }
    return { district: r.district, takings: door, visits: Math.round(Number(r.visitsDay) || 0), rent: rowRent, payroll,
      after: door - rowRent - payroll, firstMonth: first, firstGoods: goods, running: run, net: first - goods - payroll - rowRent - run };
  });
  const picked = street ? priced.find(r => r.district === street) || null : null;
  /* the first month: the street's share of the door, and never more than the rota can serve */
  const firstShare = OPENING_RAMP.firstShare;
  const doorFirst = picked ? Math.round(picked.takings * firstShare) : 0;
  const rotaFirst = rota ? Math.round(rota.unitsMonth * rota.price) : null;
  const firstMonth = picked ? (rotaFirst === null ? doorFirst : Math.min(doorFirst, rotaFirst)) : 0;
  const firstGoods = picked && rota ? Math.round(Math.min(rota.unitsMonth, (firstMonth / Math.max(0.01, rota.price))) * rota.cost) : 0;
  /* the running costs the month carries whether or not it sells: power, repairs, insurance, the card machine and waste */
  let running = null;
  if (picked) {
    try {
      const oh = businessOverheads(S, { premises: { kind: 'rented', label: unit ? unit.label : '', areaM2: unit ? unit.areaM2 : undefined, monthlyRentLocal: rent, conditionPct: 90 }, typeId, overheadsLocalV1: true }, { takings: firstMonth, goods: firstGoods });
      running = { total: oh.total, lines: oh.lines };
    } catch (e) { running = null; }
  }
  return {
    /* v676bi - THE COUNT IS THE CREW THE PAYROLL PRICES. This returned every role the trade hires while payroll was summed over
       launchRolesForCard, so the card read "one month's wage for its 5 people" beside a two-head wage bill, and on another
       venture "6 of its 4". One list: the roster the press hires. */
    ok: priced.length > 0, usable: !!unit, rows: priced, unit, unitId: unit ? unit.unitId : null, rent, payroll,
    roles: launchRolesForCard.roles.length ? launchRolesForCard.roles : roles, ticket,
    district: picked ? picked.district : null, door: picked ? picked.takings : 0, visits: picked ? picked.visits : 0,
    after: picked ? picked.after : null, rota, firstMonth, firstGoods, firstShare, running, monthsToFull: OPENING_RAMP.monthsToFull
  };
}

/* Weak7-B: THE DOOR WITHOUT THE STREET LIST. launchDistrictQuote
   prices every street's first month with a press build per street,
   because the launch card prints that list. The Start row prints none
   of it: it needs the one door the card would open - the street, the
   unit on it, its rent - and whether that door is usable at all. This
   resolves exactly the unit launchDistrictQuote resolves (the picked
   unit, else launchUnitFor on the street, else the street's first
   rented unit; null where no rung holds the crew, as the quote's
   v882 guard answers null) and reports usable the way the row read
   it off the quote (quote.ok || quote.usable: a street list exists,
   or a unit does). The street list's existence is only asked when
   there is no unit, the one case where it decides usable. Nothing
   here prices a month, so the row's door is the card's door at the
   cost of resolving it, and the card still asks the full quote. */
const _launchDoorUnitCache = new Map();
export function launchDoorUnitFor(S, typeId, district = null, cityOverride = null, unitId = null) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  return memoisedPricing(_launchDoorUnitCache, [S, typeId, district, cityOverride, unitId],
    () => launchDoorUnitUncached(S, typeId, district, cityOverride, unitId));
}
function launchDoorUnitUncached(S, typeId, district = null, cityOverride = null, unitId = null) {
  const city = cityOverride || S.city;
  const country = S.country;
  const street = district || defaultLaunchStreet(S, typeId, city);
  /* the quote's v882 guard, asked on the street it resolves to:
     launchUnitFor with no street resolves that same default street
     inside, so this is the same unit the guard checks, and when no
     street was picked it is also the unit on the street below. */
  let holdsUnit = null, holdsThrew = false;
  try { holdsUnit = launchUnitFor(S, typeId, district ? null : street, city); } catch (_e) { holdsThrew = true; }
  if (!holdsUnit && !holdsThrew) return null;
  const bizLike = { typeId: stockCatalogIdFor(typeId) || catalogVentureId(typeId), city, country, figuresCurrency: country };
  const units = listCommercialPremises(S, city, country, country, bizLike, street || null).filter(u => u.kind === 'rented');
  const unitOnStreet = (name) => {
    const u = (!district && !holdsThrew && String(name || '') === String(street || '')) ? holdsUnit : launchUnitFor(S, typeId, name || null, city);
    if (u) return u;
    const list = listCommercialPremises(S, city, country, country, bizLike, name || null).filter(x => x.kind === 'rented');
    return list[0] || null;
  };
  let chosenUnit = unitId ? (units.find(u => String(u.unitId) === String(unitId)) || null) : null;
  if (unitId && !chosenUnit) { try { chosenUnit = listCommercialPremises(S, city, country, country, { city, country, figuresCurrency: country }, street || null).find(u => String(u.unitId) === String(unitId)) || null; } catch (_e) { chosenUnit = null; } }
  const unit = chosenUnit || unitOnStreet(street) || units[0] || null;
  const rent = Math.round(Number(unit && unit.monthlyRentLocal) || 0);
  const usable = !!unit || !!defaultLaunchStreet(S, typeId, city);
  return { usable, unit, unitId: unit ? unit.unitId : null, rent, district: street || null };
}

export function setBusinessDistrict(S, biz, district, opts = {}) {
  if (!biz) return { ok: false, msg: 'No such business.' };
  if (!biz.premises) return { ok: false, msg: 'Give the shop place first, then say which district they are in.' };
  if (biz.premises.kind === 'home') return { ok: false, msg: `${biz.name} runs from home. A home is where it is, so there is no district to pick. Sign a lease to choose where it trades.` };
  if (biz.premises.districtFromUnit) return { ok: false, msg: `${biz.name} stands in ${biz.premises.district}: it trades from a unit in your own building there.` };
  const list = districtsForCity(biz.city || S.city, biz.country || S.country);
  if (district && !list.includes(district)) return { ok: false, msg: `${district} is not a district with a population figure in ${biz.city || S.city}.` };
  /* v532 — an empty district is not a decision to confirm: a shop with no district is a hole in the record, so the screen
     asks him where it stands and nothing is previewed with a 0 against 0. */
  if (!district) {
    /* v730 - SAY WHAT THE CARD CAN DO. With rows to choose from, the control wants a choice; with no rows on record for the
       city, the shop stands in the city itself and says so, rather than sending the player back to an empty list. */
    if (!list.length) {
      biz.premises.districtCityOnly = true;
      return { ok: true, msg: `${biz.name} stands in ${biz.city || S.city}. No districts are on record for ${biz.city || S.city}, so it trades from the city itself.` };
    }
    if ((biz.premises.district || null) === null) return { ok: false, msg: `Choose a district first.` };
    biz.premises.district = null;
    return { ok: true, msg: `${biz.name} is no longer placed in a district.` };
  }
  /* v764 - PRESSING PLACE IT ON THE STREET THE SHOP ALREADY STANDS ON IS NOT A MOVE. The button is drawn with the stored
     street already chosen, so the press that changes nothing on the card was still a move in the engine: it repriced the
     rent, charged a month's rent as a fit-out and took the next month's trade, and the card looked exactly as it did before
     (measured on a Cairo shop standing in Maadi: 27,675 EGP charged, rent 5,000 to 27,675, a month without trade). A move
     needs a move. */
  if (district === String(biz.premises.district || '')) {
    return { ok: true, msg: `${biz.name} already stands in ${district}. Nothing changed and nothing was charged.` };
  }
  /* v764 - A FIRST PLACEMENT IS NOT A MOVE. A shop opened without choosing where it stands has no street on record, and
     saying where it is should not charge a fit-out or take a month of trade it never lost. The street sets the rent from the
     next month, exactly as an accepted rent review does, and the months already traded are untouched. Once a street is on
     record every later change is a move and pays for itself. */
  if (!String(biz.premises.district || '')) {
    const firstUnit = biz.premises.kind === 'rented' && biz.premises.unitId
      ? listCommercialPremises(S, biz.city, biz.country || S.country, biz.figuresCurrency || biz.country || S.country, biz, district).find(u => u.unitId === biz.premises.unitId)
      : null;
    const book = biz.figuresCurrency || biz.country || S.country;
    const wasRent = Math.round(Number(biz.premises.monthlyRentLocal) || 0);
    const nowRent = firstUnit ? Math.round(Number(firstUnit.monthlyRentLocal) || 0) : wasRent;
    biz.premises.district = district;
    if (firstUnit && nowRent > 0) {
      biz.premises.monthlyRentLocal = nowRent;
      biz.premises.valueNative = firstUnit.valueNative;
    }
    recordJournal(S, `${biz.name} was placed in ${district}, the street it stands on. Rent is ${formatMoney(nowRent, book)} a month from next month${nowRent !== wasRent ? `, was ${formatMoney(wasRent, book)}` : ''}; nothing was charged for a fit-out and no month loses its trade.`, 'business');
    return {
      ok: true,
      msg: `${biz.name} now stands in ${district}. Rent is ${formatMoney(nowRent, book)} a month from next month${nowRent !== wasRent ? `, was ${formatMoney(wasRent, book)}` : ''}. Nothing was charged for a fit-out, and the months already traded are not affected.`,
    };  }
  if ((biz.history || []).length > 0 && opts.confirmedMove !== true) {
    const preview = districtChangePreview(S, biz, district);
    if (preview.ceilNow !== preview.ceilThen) return { ok: false, needsMoveConfirm: true, kind: 'district', preview, msg: `This changes what ${biz.name}'s district can give it. Check the numbers before you agree.` };
  }
  /* v557 - moving the shop to another district is a fit-out and a month without trade, not a dropdown. The fit-out
     costs one month's rent; the month is marked and the P&L takes the trade out of it once. */
  const oldRent = Math.round(Number(biz.premises.monthlyRentLocal) || 0);
  /* v579 - THE STREET SETS THE RENT, SO THE MOVE REPRICES IT. A shop that moves from a cheap street to a busy one keeps the
     unit and its area and pays the new street's rent from the month it lands, and the fit-out is one month of that rent. */
  const repriced = biz.premises.kind === 'rented' && biz.premises.unitId
    ? listCommercialPremises(S, biz.city, biz.country || S.country, biz.figuresCurrency || biz.country || S.country, biz, district).find(u => u.unitId === biz.premises.unitId)
    : null;
  const newRent = repriced ? Math.round(Number(repriced.monthlyRentLocal) || 0) : oldRent;
  const fitOut = newRent;
  if (fitOut > 0 && (Number(S.money.cash) || 0) < fitOut) {
    return { ok: false, msg: `The fit-out at the new address costs ${formatMoney(fitOut, biz.figuresCurrency || biz.country || S.country)} (one month's rent), you have ${formatMoney(S.money.cash, S.country)}.` };
  }
  const fromDistrict = biz.premises.district || 'no district';
  biz.premises.district = district || null;
  if (repriced && newRent > 0) {
    biz.premises.monthlyRentLocal = repriced.monthlyRentLocal;
    biz.premises.valueNative = repriced.valueNative;
  }
  if (fitOut > 0) walletMove(S, -fitOut, `Fit-out, moving ${biz.name} to ${district}`, 'business');
  /* v572 - THE FITTED-OUT MONTH IS THE NEXT ONE. The flag was stamped with the month that had just settled, so the lost month
     never landed anywhere: the P&L for that month was already written. It is stamped on the month that will settle next,
     which is the month the preview tells him he will trade nothing. */
  const nextIdx = S.year * 12 + S.month + 1;
  /* v844 - a district change is a move to a different street: twenty days shut, never a wiped month */
  biz.premises.fitOutDays = MOVE_FITOUT_DAYS_OTHER_STREET;
  biz.premises.moveMonthIdx = nextIdx;
  biz.premises.moveYear = Math.floor((nextIdx - 1) / 12);
  biz.premises.moveMonth = ((nextIdx - 1) % 12) + 1;
  recordJournal(S, `${biz.name} moved from ${fromDistrict} to ${district}. Fit-out ${formatMoney(fitOut, biz.figuresCurrency || biz.country || S.country)}, and no trade until next month.` + (repriced && newRent !== oldRent ? ` Rent is now ${formatMoney(newRent, biz.figuresCurrency || biz.country || S.country)} a month, was ${formatMoney(oldRent, biz.figuresCurrency || biz.country || S.country)}.` : ''), 'business');
  return { ok: true, msg: `${biz.name} is now placed in ${district}. The fit-out cost ${formatMoney(fitOut, biz.figuresCurrency || biz.country || S.country)} and it takes no trade until next month.` };
}

function districtDemandHtml(S, biz) {
  const t = biz.typeId;
  if (!(t === 'cafe' || SHOP_REFUSED[t])) return '';
  const money = v => esc(formatMoney(Math.round(v), biz.figuresCurrency || biz.country || S.country));
  const d = shopDemand({ typeId: t, district: biz.premises && biz.premises.district, year: S.year, country: biz.country || S.country });
  /* Batch57 audit: the head repeated the refusal's own fact in hard
     words ("On the general business chain, no district figure")
     before the refusal said it again. The refusal stands alone. */
  if (d.kind === 'refused') return `<p class="muted" style="margin:4px 0">${esc(d.refusal)}</p>`;
  const list = districtsForCity(biz.city || S.city, biz.country || S.country);
  const fromUnit = !!(biz.premises && biz.premises.districtFromUnit);
  /* v764 - THE SAME CONTROL, THE SAME RULE AS THE PLACES CARD. It was drawn for a shop run from home, which can never be
     placed in a district, and its button answered "Choose a district first" with the placeholder still showing: a control
     that could not do what it looked like it did. Where a district can be set, the button stays dead until a street is
     chosen and the note says so. */
  const canPick = !!(biz.premises && biz.premises.kind !== 'home');
  const sel = fromUnit ? `<p class="muted" style="margin:4px 0">District: ${esc(biz.premises.district)} (from the unit)</p>`
    : list.length && canPick ? `<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><label class="muted" for="biz-demand-district-${esc(biz.id)}">District</label><select id="biz-demand-district-${esc(biz.id)}" data-district="${esc(biz.id)}" data-stored="${esc(biz.premises.district || '')}">
      ${biz.premises.district ? '' : '<option value="" selected disabled>Where does it stand?</option>'}${list.map(x => `<option value="${esc(x)}"${biz.premises.district === x ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <button class="btn btn-sm" data-action="biz-set-district" data-biz="${esc(biz.id)}" disabled>${biz.premises.district ? 'Move the shop here' : 'Place the shop here'}</button></div>${biz.premises.district ? '' : '<p class="muted" style="margin:4px 0">Pick the street it stands on, then press Place the shop here.</p>'}`
    : '';
  if (!d.ok) return `<p class="muted" style="margin:4px 0">${esc(d.refusal)}</p>${sel}`;
  const shops = sameDistrictShops(S, biz);
  const shared = shops > 1 ? ` You have ${shops} cafes in ${esc(d.district)} and they share the room, so each gets ${money(d.ceilingMonthly / shops)}.` : '';
  const last = biz.lastPL && biz.lastPL.districtCeiling && biz.lastPL.districtCeiling.district === d.district ? biz.lastPL.districtCeiling : null;
  const line = last
    ? (last.limited
      ? `${esc(d.district)} held this shop to ${money(last.ceiling)} last month, the most it lets one cafe take. Left alone it would have taken ${money(last.beforeCeiling || last.chain)}`
      : `Takes ${(last.shareOfPool * 100).toFixed(1)}% of what ${esc(d.district)} spends in cafes a month, under the ${money(last.ceiling)} ceiling`)
    : `The most ${esc(d.district)} lets this cafe take is ${money(d.ceilingMonthly / shops)} a month`;
  return `<p style="margin:4px 0;font-size:0.9rem"><strong>${line}.</strong>${shared}</p>${sel}
    <details class="why"><summary>How the district figure works</summary><div style="line-height:1.45">
      <p style="margin:6px 0">People around the shop: ${Math.round(d.pop).toLocaleString('en-US')} in ${d.year}, the census count of ${d.census.toLocaleString('en-US')} (${esc(d.row.unit)}) brought forward at ${(( Math.pow(d.growth, 1 / ((d.year + 0.5) - (d.row.baseYear || 2017.24))) - 1) * 100).toFixed(2)}% a year. That is an estimate. ${d.row.basis ? esc(d.row.basis) + '.' : ''}</p>
      <p style="margin:6px 0">Spend on meals out per person: ${money(d.spendPerHead)} a year, from the 2021/22 household survey (catering services line), brought up to ${d.year} prices with the same wage index the staff wages use. Households that reported nothing count as spending nothing.</p>
      <p style="margin:6px 0">Cafes' share of that: 37%, which is what cafes were of Egypt's eating-out sales in 2016. District cafe spend: ${money(d.poolMonthly)} a month.</p>
      <p style="margin:6px 0">Ceiling for the district's cafes: ${money(d.ceilingMonthly)} a month, a tenth of that. Cafes of yours in the same district share it equally, so a second cafe there leaves each with less. This tenth is an assumption, not a published figure: no cafe count per district was found. Staff, morale, repeat customers, price and place still decide how much of the ceiling you reach.</p>
    </div></details>`;
}

export function renderBusinessPremisesSection(S, biz) {
  if (!biz) return '';
  const p = biz.premises || null;
  const factor = premisesRevenueFactor(biz);
  /* v2.20 I4 — the level cap is stated ONCE per card, in the card
     pill (views.js, from businessLevelCap). This section never
     restates it: no "Level cap" pill here, and the run-from-home line
     no longer repeats "Level capped at 2". */
  /* v607 - THE DESK PRICES THE STREET THE SHOP IS ON, NOT THE CITY. The list was read without the shop's district, so the size
     ladder quoted the city's rent while the Places tab, one tap away, quoted the street's: his Maadi shop read Medium 6,390 and
     Large 12,780 here against 4,220 and 8,440 there, and the move he confirmed would have charged the second figure. Same
     call, same district, so the two screens cannot disagree and the confirm panel cannot contradict the card. */
  const units = listCommercialPremises(S, biz.city, biz.country||S.country, biz.figuresCurrency||biz.country||S.country, biz, biz.premises?.district || null);
  const repairCost = p ? repairCostLocal(S, biz) : 0;
  const due = p ? rentReviewDue(S, biz) : false;
  const pending = p && p.pendingReview ? p.pendingReview : null;

  /* v517: the rent he gives up by using his own floor, on the card, since it is what the choice costs him */
  const devUnit = p && typeof p.unitId === 'string' && p.unitId.startsWith('dev:') ? ((S.propertyDev && S.propertyDev.units) || []).find((x) => 'dev:' + x.id === p.unitId) : null;
  const giveUpRent = devUnit ? unitRentNow(S, devUnit) : 0;
  const giveUp = giveUpRent > 0 ? `, but it could be let for <strong class="figs">${esc(formatMoney(giveUpRent, devUnit.country || S.country))}/mo</strong>, which you give up` : '';
  /* v607 - A SIGNED LEASE IS NOT "NO PREMISES". A move that lands in a month the shop has already settled is held for one
     month, so the screen and that month's card agree (v605); this line then read "No premises, this business has no unit on
     its lease yet" over a save that holds the unit and its rent, and it read as a lost lease. The unit is named with the rent
     it will charge, and the month it starts charging. */
  const heldLease = biz.pendingPremises && biz.pendingPremises.label ? biz.pendingPremises : null;
  const current = !p ? `<span class="muted">No place yet. Rent a unit below, use a place you own, or run it from home.</span>`
    : p.kind === 'home'
      ? (heldLease
        ? `<span><strong>${esc(heldLease.label)}</strong> · lease signed, rent <strong class="figs">${esc(formatMoney(Number(heldLease.monthlyRentLocal) || 0, biz.figuresCurrency||biz.country||S.country))}/mo</strong>, charged from next month</span>`
        : `<span><strong>No place yet</strong> · this business has no unit on its lease yet</span>`)
      : `<span><strong>${esc(p.label)}</strong> · ${p.kind === 'rented' ? `Rent: <strong class="figs">${esc(formatMoney(p.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country))}/mo</strong>` : `Owned, no rent${giveUp}`} · Condition: <strong class="${(p.conditionPct ?? 100) < 60 ? 'text-bad' : 'text-good'}">${Math.round(p.conditionPct ?? 100)}%</strong>${factor < 1 ? ` · Run-down place: money taken in x${factor}` : ''}${p.kind === 'rented' && typeof p.leaseMonthsLeft === 'number' ? ` · Lease: ${p.leaseMonthsLeft} month${p.leaseMonthsLeft === 1 ? '' : 's'} left` : ''}</span>`;

  /* v532 — one tap must never move a shop that has customers. A traded shop's unit buttons say "Move this branch here", the
     confirm panel shows the rent and the takings before and after, and "Open a second branch" sits beside them because a
     second location is a branch, not a move. */
  const traded = !!(p && (biz.history || []).length > 0);
  const pend = S.career && S.career._movePreview && S.career._movePreview.bizId === biz.id ? S.career._movePreview : null;
  const pv = pend ? businessMovePreview(S, biz, pend.unitId, pend.district || null) : null;
  const money = (v) => esc(formatMoney(Math.round(v || 0), biz.figuresCurrency || biz.country || S.country));
  const stockUnits = (n) => Number(n || 0).toLocaleString('en-US');
  /* v572 - one interpolation per line. A div built from three separate interpolations printed only the first number and
     dropped the rest of the sentence, so each sentence is composed first and dropped in whole. */
  const rentLine = pv ? 'Rent: ' + money(pv.curRent) + ' a month now, ' + money(pv.newRent) + ' a month there.' : '';
  /* with no district picked the door there is not priced: a number here would be a guess dressed as an estimate */
  const takeLine = pv ? (pv.district
    ? 'Takings, an estimate: ' + money(pv.takingsNow) + ' last month here, about ' + esc(aboutMoney(pv.takingsThere, biz.figuresCurrency || biz.country || S.country)) + ' a month there' + (pv.visitsThere ? ' (' + pv.visitsThere + ' visits a day against ' + pv.visitsNow + ' now).' : '.')
    : 'Takings, an estimate: ' + money(pv.takingsNow) + ' last month here.' + (pv.districtRows.length ? ' The door there is not priced until you pick the district below.' : '')) : '';
  const afterLine = pv ? 'Wage bill he already pays: ' + money(pv.payroll) + ' a month.' + (pv.district
    ? ' A month after the rent and the wage bill: ' + money(pv.curAfter) + ' here, about ' + esc(aboutMoney(pv.newAfter, biz.figuresCurrency || biz.country || S.country)) + ' there (estimate).'
    : ' Here, after the rent and the wage bill: ' + money(pv.curAfter) + '. At the rent there, on the same takings: about ' + esc(aboutMoney(pv.hereAtNewRent, biz.figuresCurrency || biz.country || S.country)) + ' (estimate).') : '';
  /* A MOVE INTO A CITY THAT HAS DISTRICTS NEEDS ONE: the panel asks him to pick, so the button that moves is off until he has. */
  const noDistrict = !!(pv && pv.ok && !pv.district);
  const needsPick = noDistrict && pv.districtRows.length > 0;
  const movePanel = pv && pv.ok ? `
      <div class="card bd-keep" style="margin:6px 0;border:2px solid var(--brand-crimson);background:rgba(180,35,24,0.06)">
        <strong>Move ${esc(biz.name)} from ${esc(pv.curLabel)} to ${esc(pv.unit.label)}?</strong>
        <div class="muted" style="margin:4px 0">${rentLine}</div>
        <div class="muted" style="margin:4px 0">${takeLine}</div>
        <div class="muted" style="margin:4px 0" class="${(pv.newAfter ?? 0) < 0 ? 'text-bad' : ''}">${afterLine}</div>
        ${pv.turnsLoss ? `<div class="muted" style="margin:4px 0"><strong class="text-bad">This turns a month that covers its rent and wage bill into one that does not: short ${money(Math.abs(pv.newAfter || 0))} a month.</strong></div>` : ''}
        ${noDistrict && !pv.districtRows.length ? `<div class="muted" style="margin:4px 0">${pv.doorBasis === 'no-districts'
          ? `There are no districts to choose from in ${esc(biz.city || S.city || 'this city')}. The door there is priced by the venture itself, not by a street.`
          : `This venture's door is not set by a district: its trade comes from its own customers, so there is no street to pick here.`}</div>` : ''}
        ${!pv.ceilingKnown ? `<div class="muted" style="margin:4px 0">This venture has no district ceiling: the model declines to price one, so no ceiling is shown rather than a zero.</div>` : ''}
        ${pv.districtRows.length ? `<div class="muted" style="margin:6px 0 2px">Where it trades sets the door and the rent.</div>
        ${pv.districtRows.map(r => `<button class="btn btn-sm ${pv.district === r.district ? 'btn-navy' : ''}" data-action="biz-premises-move-district" data-biz="${esc(biz.id)}" data-unit="${esc(pend.unitId)}" data-district="${esc(r.district)}" style="display:block;width:100%;text-align:left;margin:3px 0;white-space:normal">${esc(r.district)}: would take about ${esc(aboutMoney(r.takings, biz.figuresCurrency || biz.country || S.country))}, rent ${money(r.rent)}, and a month after the rent and the wage bill ${r.after < 0 ? '−' : '+'}about ${esc(aboutMoney(Math.abs(r.after), biz.figuresCurrency || biz.country || S.country))} (estimate)</button>`).join('')}` : ''}
        ${needsPick ? `<div class="muted" style="margin:4px 0">Pick the district above to move.</div>` : ''}
        ${pv.fittedOut && pv.district ? `<div class="muted" style="margin:4px 0">The month it is fitted out trades nothing: about ${esc(aboutMoney(pv.fittedOutCost, biz.figuresCurrency || biz.country || S.country))} of takings, with the rent and the wages still running.</div>` : ''}
        ${pv.stockShort ? `<div class="muted" style="margin:4px 0">That door needs a shelf of about ${stockUnits(pv.stockNeeded)} units a month. You carry ${stockUnits(pv.shelfHeld)}, about ${pv.stockWeeks} weeks of your old trade, so the first month there sells out.</div>` : ''}
        <div class="muted" style="margin:4px 0">Your stock, your staff and your manager move with the shop.</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
          <button class="btn btn-sm" data-action="biz-premises-move-confirm" data-biz="${esc(biz.id)}" data-unit="${esc(pend.unitId)}" style="white-space:nowrap"${needsPick ? ' disabled aria-disabled="true"' : ''}>Move it anyway</button>
          <button class="btn btn-sm btn-primary" data-action="biz-premises-move-cancel" style="white-space:nowrap">Keep it where it is</button>
        </div>
      </div>` : '';
  const ownUnits = units.filter((u) => u.typeKind === 'devunit');
  /* v852 - THE ROW NAMES WHAT SIGNING TAKES, AND WHEN. Parent ruling, 7 Dec 2026: a row that says "Rent: 457,500/mo" and a
     button that says "Rent this unit" tells him nothing about the money leaving his wallet when he presses it, and the only
     place that was said was the launch card. THE BRANCH IS NOT A BUG, IT IS ACCOUNTING: rentBusinessPremises takes the first
     month's rent out of the wallet at signing when this month's books have already settled, and leaves it to the month's own
     P&L when they have not, so the row reads the same branch it does and names which one applies. On a MOVE the row also names
     the fit-out, because a move has trade to lose: ten days shut on the same street, twenty on a different one, and the rent
     and the wages run through it - the same figure the move panel prints after he presses, said here before he does. A first
     rent has no trade to lose, so that sentence is on the move branch only. */
  const monthBooksSettled = !!biz.lastPL && Number(biz.lastPL.year) === S.year && Number(biz.lastPL.month) === S.month;
  /* Batch55 audit: that signing sentence printed in full on every
     rentable row — four times on a settled retail Premises page,
     577 visible words — though only the rent figure changed, and
     the figure already stands on the row and its button. The rule
     is stated once above the list, before any press, with the same
     settled-books branch and the same fit-out days; where rows
     differ on the street, both day counts are named once. */
  const signable = units.filter((u) => u.kind === 'rented' && !(p && p.unitId === u.unitId));
  const oldStreet = biz.premises && biz.premises.district ? String(biz.premises.district) : null;
  const shutSet = [...new Set(signable.map((u) => {
    const newStreet = unitStreet(u);
    return oldStreet && newStreet && oldStreet === String(newStreet) ? MOVE_FITOUT_DAYS_SAME_STREET : MOVE_FITOUT_DAYS_OTHER_STREET;
  }))];
  const shutWords = shutSet.length > 1
    ? `${MOVE_FITOUT_DAYS_SAME_STREET} days on this street, ${MOVE_FITOUT_DAYS_OTHER_STREET} days on a different street,`
    : `${shutSet[0]} days`;
  const signNote = signable.length
    ? `<p class="muted" style="font-size:0.85rem;margin:4px 0">Signing a unit below: its first month's rent, the figure on its button, is charged ${monthBooksSettled
      ? 'now, because this month&#39;s books have already settled'
      : 'in this month&#39;s books, which have not settled yet'}.${traded
      ? ` Moving there shuts the shop ${shutWords} for the fit-out: the trade those days would have taken is lost, and the rent and the wages still run.`
      : ''}</p>`
    : '';
  const renderUnitRows = (list) => list.map((u) => {
    const cur = biz.figuresCurrency || biz.country || S.country;
    const rentWords = u.kind === 'rented' ? esc(formatMoney(u.monthlyRentLocal, cur)) : '';
    const inUse = !!(p && p.unitId === u.unitId);
    const label = inUse
      ? '✓ In use'
      : (u.kind === 'rented'
        ? `${traded ? 'Move this branch here' : 'Rent this unit'} · ${rentWords}`
        : (traded ? 'Move this branch here, no rent' : 'Use this property'));
    return `
          <div class="item-row">
            <div class="item-row-main">
              <strong>${esc(u.label)}</strong>
              <span>${u.areaM2 ? `${u.areaM2} m² · ` : ''}${u.kind === 'rented' ? `Rent: <strong class="figs">${rentWords}/mo</strong>` : 'No rent, you own it'} · Condition ${Math.round(u.conditionPct)}%${u.desc ? ` · ${esc(u.desc)}` : ''}</span>
              ${u.kind === 'rented' && u.rentDistrictFallback ? `<span>A ${esc(biz.city || S.city || 'city')} rate, not a street rate: there is no published rent for ${esc(u.rentDistrict || 'this district')}, so this is the city's own figure per square metre.</span>` : ''}
            </div>
            <button class="btn btn-sm ${inUse ? 'btn-navy' : ''}" data-action="biz-premises-rent" data-biz="${esc(biz.id)}" data-unit="${esc(u.unitId)}" ${inUse ? 'disabled' : ''}>${label}</button>
          </div>`;
  }).join('');
  /* Batch57 audit: every unit to rent printed flat under the place
     card (five rows on a settled retail shop, Premises 451 visible
     words). The unit in use stays in sight; the other units fold
     under one tap card whose head names how many there are and
     the cheapest rent, every row and button inside. With no unit
     in use the whole list folds the same way. One other unit alone
     stays flat: its head would read as long as the row.
     A move already picked opens the fold, so its row is in sight
     beside the confirm panel above. The signing note stays above
     the fold, before any press. */
  const streetUnits = units.filter((u) => u.typeKind !== 'devunit');
  const heldUnits = streetUnits.filter((u) => p && p.unitId === u.unitId);
  const otherUnits = streetUnits.filter((u) => !(p && p.unitId === u.unitId));
  const cheapestRent = otherUnits.reduce((m, u) => {
    const r = u.kind === 'rented' ? Math.round(Number(u.monthlyRentLocal) || 0) : 0;
    return r > 0 && (m === null || r < m) ? r : m;
  }, null);
  const unitListHtml = otherUnits.length >= 2
    ? renderUnitRows(heldUnits)
      + `<details class="tap-section" data-panel="premises-other-units"${pend && otherUnits.some((u) => u.unitId === pend.unitId) ? ' open' : ''}><summary><span>${heldUnits.length ? 'Other units to rent' : 'Units to rent'} (${otherUnits.length})</span><span class="hud-pill">${cheapestRent !== null ? `from ${money(cheapestRent)}/mo · ` : ''}tap to open</span></summary>${renderUnitRows(otherUnits)}</details>`
    : renderUnitRows(streetUnits);
  return `
    <div class="card" style="margin-top:8px">
      <div class="section-head"><h4>Place, ${esc(biz.name)}</h4></div>
      <div class="item-row"><div class="item-row-main">${current}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${p && p.kind !== 'home' && repairCost > 0 ? `<button class="btn btn-sm" data-action="biz-premises-repair" data-biz="${esc(biz.id)}">Repair (${esc(formatMoney(repairCost, biz.figuresCurrency||biz.country||S.country))})</button>` : ''}
          ${p && p.kind === 'rented' && pending ? `
            <button class="btn btn-primary btn-sm" data-action="biz-premises-review-accept" data-biz="${esc(biz.id)}">Accept new rent ${esc(formatMoney(pending.newRentLocal, biz.figuresCurrency||biz.country||S.country))}/mo</button>
            <button class="btn btn-sm" data-action="biz-premises-review-decline" data-biz="${esc(biz.id)}">Decline</button>` : ''}
          ${p && p.kind === 'rented' && !pending && due ? `<button class="btn btn-sm" data-action="biz-premises-review" data-biz="${esc(biz.id)}">Renew the lease</button>` : ''}

        </div>
      </div>
      ${p && p.lastRentEvent ? `<p class="muted" style="font-size:0.85rem">Rent last moved at ${p.lastRentEvent.cause === 'correction' ? 'the renewal, on a correction to a figure under this lease' : 'the renewal'} (${esc(String(p.lastRentEvent.month))}/${esc(String(p.lastRentEvent.year))}): <strong class="figs">${esc(formatMoney(p.lastRentEvent.fromLocal, biz.figuresCurrency||biz.country||S.country))}</strong> to <strong class="figs">${esc(formatMoney(p.lastRentEvent.toLocal, biz.figuresCurrency||biz.country||S.country))}</strong> a month. Nothing moves between renewals.</p>` : ''}
      ${pending ? `<p class="muted" style="font-size:0.85rem">${pending.cause === 'correction' ? 'Correction at the renewal' : 'Renewal'}: <strong class="figs">${esc(formatMoney(pending.newRentLocal, biz.figuresCurrency||biz.country||S.country))}/mo</strong> (was ${esc(formatMoney(p.monthlyRentLocal, biz.figuresCurrency||biz.country||S.country))}/mo, ${pending.pct >= 0 ? '+' : ''}${pending.pct}%). Nothing changes until you accept. The old rent is still charged.</p>` : ''}
      ${movePanel}
      ${districtDemandHtml(S, biz)}
      <p class="muted" style="font-size:0.85rem;margin:4px 0">A second location is a branch: its own rent, staff, customers and profit, and this shop stays as it is. <button class="btn btn-sm" data-action="biz-branch-open" data-biz="${esc(biz.id)}" data-city="${esc(biz.city || S.city)}" style="white-space:nowrap">Open a second branch</button></p>
      <div style="margin-top:6px">
        <strong style="font-size:0.82rem">Rent a unit in ${esc(biz.city || S.city)}:</strong>
        <span class="muted" style="font-size:0.78rem">${biz.premises && biz.premises.district ? `priced on ${esc(biz.premises.district)} rents` : 'priced on an average street'}</span>
        ${signNote}
        ${unitListHtml}
        ${ownUnits.length ? `<details class="why"${p && typeof p.unitId === 'string' && p.unitId.startsWith('dev:') ? ' open' : ''}><summary>Shop floors in your own buildings (${ownUnits.length})</summary>${renderUnitRows(ownUnits)}</details>` : ''}
      </div>
    </div>
  `;
}

/* v664 - A DISTRICT THE FORECAST WARNS ABOUT IS NEVER THE DEFAULT PICK. Parent ruling, 4 Dec 2026: where the forecast says
   a shop loses money in a district, the card says so in plain words and that district is not offered as the obvious move.
   This is the one function that decides the order, so the screen renders what it returns instead of ranking districts itself.
   Each district is quoted through launchDistrictQuote and settled through forecastSteadyMonth on a copy of the state, so the
   warning a district carries is the same figure its card would print - one owner per number, as everywhere else.
   WHAT IT RETURNS: rows sorted so every district the forecast does not warn about comes first, best net first, and the
   warned ones after them, worst last; and defaultPick, the first unwarned district, or null when every district is warned
   (in which case the screen must not pre-select anything and must show the warnings).
   THE CALL, for the screens builder:
     const { rows, defaultPick } = launchDistrictOrder(S, 'cafe', districtNames, 'full_time');
     rows: [{ district, rent, net, warned, warning }]   warning is '' unless warned.
   Nothing is written to the real state: every shop is built and settled on a clone. */
/* v870 - ONE STEADY MONTH, BUILT ONCE. The card's "Steady month" row and the district rows' forecast were two builds of the
   same projection and they disagreed on the same shop in the same state: the card stepped the copy past the first month and
   restocked it to the standing order the shop itself keeps (v858), while the rows settled forecastSteadyMonth on the shop
   exactly as it was created, carrying the opening cover - a shelf no month it will ever run carries. On the v668 fixture that
   was 42,508 against 52,214 in Egypt and 18,832 against 18,926 in the USA for one cafe. The recipe lives here now and both
   readers call it, so a projection is a month after the first one, on the standing-order shelf, wherever it is quoted. */
export function steadyMonthForLaunch(S, biz, { steps = 2 } = {}) {
  if (!S || !biz || !biz.id) return null;
  try {
    const S2 = JSON.parse(JSON.stringify(S));
    for (let i = 0; i < steps; i++) {
      if (S2.month === 12) { S2.month = 1; S2.year = (S2.year || 2000) + 1; } else S2.month = (S2.month || 1) + 1;
    }
    const list = (S2.career && S2.career.businesses) || [];
    const b2 = list.find(x => x && x.id === biz.id);
    if (!b2) return null;
    b2.repeatRate = 0.83; b2.rngLock = 1;
    /* what it serves in a month at the settled repeat rate, with nothing in the way */
    const probe = JSON.parse(JSON.stringify(b2));
    probe.shelf = {}; for (const k of Object.keys(b2.shelf || {})) probe.shelf[k] = 1000000;
    probe.shelfSeeded = true; probe.rngLock = 1;
    const served = computeBusinessMonthFull(S2, probe, { skipVarianceLines: true });
    const serveUnits = served && Array.isArray(served.items) ? served.items.reduce((a, x) => a + (Number(x.units) || 0), 0) : 0;
    /* v858 - the steady month trades on the shelf the shop itself keeps: the standing order's cover, not the opening cover */
    const plan = openingStockPlan(S2, b2.typeId || biz.id, { unitsPerMonth: serveUnits, coverMonths: SHOP_STANDING_ORDER_DAYS / 30.4 });
    if (plan && plan.ok) { b2.shelf = Object.assign({}, plan.lines); b2.shelfSeeded = true; }
    b2.shelfMonthKey = null; b2.shelfMonthStart = null;
    return forecastSteadyMonth(S2, b2);
  } catch (_e) { return null; }
}
export function launchDistrictOrder(S, typeId, districts = [], mode = null) {
  const wantMode = mode === 'part_time' ? 'part_time' : 'full_time';
  const rows = [];
  for (const d of (Array.isArray(districts) ? districts : [])) {
    if (!d) continue;
    let row = { district: String(d), rent: 0, net: 0, warned: true, warning: 'no month could be priced for this district' };
    try {
      const q = launchDistrictQuote(S, typeId, d, null, wantMode);
      const S2 = cloneForPreview(S);
      if (S2) {
        const made = createBusiness(S2, typeId, 'Preview', { district: d, unitId: q.unitId, unitLabel: q.unit && q.unit.label, unitRent: q.rent, unitCondition: 90, mode: wantMode, runBy: 'self' });
        const b2 = made && made.biz;
        /* v870 - the row's forecast is the card's own steady month, from the one writer */
        const f = b2 ? steadyMonthForLaunch(S2, b2) : null;
        if (f) row = { district: String(d), rent: Math.round(Number(q.rent) || 0), net: Math.round(Number(f.net) || 0), warned: f.warnings.length > 0, warning: f.warnings[0] || '' };
      }
    } catch (_e) { /* a district that cannot be priced keeps its warned row and is never the default pick */ }
    rows.push(row);
  }
  rows.sort((a, b) => (a.warned ? 1 : 0) - (b.warned ? 1 : 0) || b.net - a.net);
  const first = rows.find(r => !r.warned);
  return { rows, defaultPick: first ? first.district : null };
}
