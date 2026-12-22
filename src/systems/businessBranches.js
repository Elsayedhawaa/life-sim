import{renderStaffListHtml}from './businessRoles.js';
import{renderPricingSectionHtml}from './businessOperations.js';
/* ============================================================================
   World Life 2.0 — Business Branches (v2.14 W4, §5)
   A branch is a REAL second location, not a multiplier.

   Contract:
   - openBranch(S, biz, cityId) creates a second business record with
     isBranch: true and parentBusinessId: <parent id>. It has its OWN
     premises (rented from the game's commercial catalogue, through
     the premises system — the first month's rent is charged and the
     rent shown is the rent the P&L charges), its OWN staff (hired
     fresh, or moved from the parent — moving a staff member removes
     them from the parent's staff list), its OWN P&L line (it is a
     normal record in S.career.businesses, so the monthly settlement
     already computes and posts its P&L like any business — no
     separate settlement path), and its OWN repeat-customer rate.
   - A branch in a city where the player has no presence costs MORE
     to start (setup cost x1.5) and earns LESS at first (smaller
     revenue share and a repeat-customer rate starting near the floor,
     30%, because nobody there knows the name). A branch in the home
     city (where the player lives / already trades) costs the base
     setup and starts with a repeat-customer rate close to the parent's.
   - sellBranch / closeBranch act on the branch alone, using the same
     rules as any business: sell at businessValuation, close for
     0.5x capital salvage plus staff severance (closeBusiness).
   - A branch can have its own manager (§2 — Worker 2 owns the
     manager system): the record accepts biz.manager in the same
     shape as any business, and openBranch leaves manager null so a
     manager can be hired for it afterwards. A branch with no manager
     runs on the player's hours like any business (mode part-time by
     default).
   - Every money move posts a ledger line (walletMove).
   ========================================================================== */

import { rand, clamp } from '../core/rng.js';
import { nextId, recordJournal, walletMove, recordLedgerEntry, ensureExtendedState } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { pickFirstName, pickFamilyName, pickFullName } from '../data/names.js';
import { convertCurrency } from '../data/economy.js';
import {
  businessValuation, normalizeBusiness, migrateBusinesses, syncBusinessMirror,
  resolveBusiness, computeBusinessMonth, closeBusiness, sellBusiness
} from './businessEngine.js';
import { seedStartingStaff } from './businessStaff.js';
import { listCommercialPremises, rentBusinessPremises, familyOfUnitId } from './businessPremises.js';
/* v2.20 merge — the branch row reads the ALLOCATED hours, not the
   intent (same rule as the card's manager line, businessManager.js):
   a branch the owner has no hours left for says so in plain words
   instead of claiming the owner runs it. No cycle: businessCapacity.js
   never imports this file. */
import { ownerHoursForBusiness, hoursNeededForMode } from './businessCapacity.js';
/* Batch12: the branch row hires for real. It used to emit a signpost
   button (biz-branch-hire-manager) that no handler answered; the fix-up
   that was meant to swap in the shortlist sat uncalled in views.js while
   businessScreens rendered this HTML raw, so the button was dead in
   play. The row now renders the branch's own manager shortlist here, at
   the source, with the same biz-hire-manager buttons as the branch card.
   No cycle: businessManager never imports this file. */
import { managerShortlist } from './businessManager.js';
import { businessSalvage } from '../data/businessValuation.js';
import { lockReason } from '../ui/lockReason.js';

export const BRANCH_SETUP_SHARE = 0.55; /* of the parent's capital invested */
export const BRANCH_NEW_CITY_SETUP_MULT = 1.5; /* no presence there: costs more */
export const BRANCH_HOME_REV_SHARE = 0.6; /* branch revenue vs parent, home city */
export const BRANCH_NEW_CITY_REV_SHARE = 0.45; /* new city: earns less at first */
export const BRANCH_NEW_CITY_REPEAT_RATE = 0.30; /* near the floor — nobody knows you */
export const BRANCH_HOME_REPEAT_DROP = 0.10; /* home city: parent repeat rate minus 0.10 */
export const BRANCH_HOME_REPEAT_FLOOR = 0.35;
export const BRANCH_STARTING_STAFF = 3;

/* v2.17 W2 — branch TYPES. A branch is not just a second shop any
   more: each type has its own setup cost, revenue share, staff, rent
   and job in the group. A kiosk is cheap and small; a warehouse is
   expensive, earns little itself, and feeds the supply chain (each
   warehouse deepens the group's bulk discount by 5% — see
   businessGrowth.js); a franchise outlet pays the royalty the OTHER
   way — the franchisee funds the fit-out, pays an upfront fee into
   the parent's retained cash, and pays 5% of the outlet's monthly
   revenue every month through the existing franchiseIncome line. */
export const BRANCH_TYPES = {
  shop: {
    id: 'shop', label: 'Second shop',
    setupShare: 0.55, revShareHome: 0.60, revShareNew: 0.45,
    costShareHome: 0.60, costShareNew: 0.45, staff: 3, premisesUnitId: 'comm_shop',
    desc: 'A full second shop: its own place, staff, rent and P&L.'
  },
  kiosk: {
    id: 'kiosk', label: 'Kiosk',
    setupShare: 0.15, revShareHome: 0.25, revShareNew: 0.25,
    costShareHome: 0.25, costShareNew: 0.25, staff: 1, premisesUnitId: 'comm_stall',
    desc: 'Cheap and small, a market-stall pitch, one person, a quarter of a shop\'s trade.'
  },
  franchise_outlet: {
    id: 'franchise_outlet', label: 'Franchise outlet',
    setupShare: 0.40, revShareHome: 0.50, revShareNew: 0.50,
    costShareHome: 0.50, costShareNew: 0.50, staff: 2, premisesUnitId: 'comm_shop',
    desc: 'A person who bought the brand shop funds the fit-out, pays you an upfront fee and 5% of the outlet\'s money taken in every month. You pay no setup cost. Only the first month\'s rent while it opens.'
  },
  warehouse: {
    id: 'warehouse', label: 'Warehouse',
    setupShare: 0.80, revShareHome: 0.20, revShareNew: 0.20,
    costShareHome: 0.30, costShareNew: 0.30, staff: 2, premisesUnitId: 'comm_workshop',
    desc: 'Expensive and earns little itself (third-party storage income only). Its real value is the supply chain: each warehouse cuts what every branch pays for stock by another 5%.'
  }
};

export function branchTypeLabel(branchType) {
  if(branchType==='subsidiary')return 'Foreign company owned by another company';
  return (BRANCH_TYPES[branchType] || BRANCH_TYPES.shop).label;
}

export function branchTypeFor(biz) {
  return BRANCH_TYPES[(biz && biz.branchType) || 'shop'] || BRANCH_TYPES.shop;
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ------------------------------------------------------------------ *
   Lookups.
   ------------------------------------------------------------------ */

export function listBranches(S, bizRef) {
  /* v766 - A LOOKUP DOES NOT MIGRATE. This ran migrateBusinesses on every call, and the businesses list calls it once per row,
     so drawing the screen normalised every business in the save as it printed: a record with no mode came back as full time and
     the hours changed from 18 to 40 between one render and the next. The migration belongs on load (gameLoop) and at creation
     (normalizeBusiness); a reader reads what is stored. */
  const parent = resolveBusiness(S, bizRef);
  if (!parent) return [];
  return (S.career.businesses || []).filter(b => b && b.isBranch && b.parentBusinessId === parent.id);
}

export function findBranch(S, branchId) {
  return (S.career.businesses || []).find(b => b && b.id === branchId && b.isBranch) || null;
}

/* Presence in a city: the player lives there, or already trades there
   (any business — parent or branch — in that city). A branch in a
   city with no presence is a new city for the business: it costs more
   to set up and starts with few repeat customers. */
export function hasPresenceInCity(S, cityId) {
  if (!cityId) return false;
  if (S.city === cityId) return true;
  return (S.career?.businesses || []).some(b => b && b.city === cityId);
}

/* v2.20 I4 — ONE branch per city, per player. Any branch in a city
   blocks every type there: a kiosk in Alexandria already IS the
   business's presence in Alexandria, so no second shop, kiosk,
   warehouse or franchise outlet is offered there — for this parent
   or any other. The old (city, type) rule offered a shop where a
   kiosk already stood. */
export function hasBranchInCity(S, cityId) {
  if (!cityId) return false;
  return (S.career?.businesses || []).some(b => b && b.isBranch && b.city === cityId);
}

/* v557 - WHAT THE OPENING MONTH IS PRICED ON. A branch's first month is the parent's per-outlet takings, because there
   is no city demand figure to price it from outside Egypt: the country data carries city names and nothing else. Rather
   than invent a Manchester multiplier, the outlet says so in one line. */
export function branchCityNote(S, parent, cityId) {
  const countryId = parent?.country || S.country;
  if (countryId === 'egy') return null;
  const city = cityId || (parent?.city || '');
  return `No city demand figure for ${city}, so this outlet opens on the parent's average.`;
}

export function branchSetupCost(S, biz, cityId) {
  return branchTypeSetupCost(S, biz, cityId, 'shop');
}

/* v2.17 W2 — the setup cost for one branch TYPE in one city. A
   franchise outlet is funded by the franchisee, not by you: its
   setupCost is what the franchisee pays, and the cash YOU need is
   only the first month's rent (totalNeeded reflects that). */
export function branchTypeSetupCost(S, biz, cityId, branchTypeRaw = 'shop') {
  const type = BRANCH_TYPES[branchTypeRaw] || BRANCH_TYPES.shop;
  const parent = resolveBusiness(S, biz);
  if (!parent) return null;
  /* v560 - A BRANCH'S SET-UP IS QUOTED IN THE BRANCH'S OWN MONEY, not the player's. */
  const book = parent.figuresCurrency || parent.country || S.country;
  const base = Math.round((parent.capitalInvested || 0) * type.setupShare);
  const isNewCity = !hasPresenceInCity(S, cityId);
  const setupCost = isNewCity ? Math.round(base * BRANCH_NEW_CITY_SETUP_MULT) : base;
  const fundedByFranchisee = type.id === 'franchise_outlet';
  return {
    type: type.id,
    typeLabel: type.label,
    base,
    setupCost,
    isNewCity,
    fundedByFranchisee,
    reason: fundedByFranchisee
      ? `A person who bought the brand shop funds the ${formatMoney(setupCost, book)} fit-out and pays you an upfront fee plus 5% of the outlet's money taken in every month. You pay no setup cost${isNewCity ? ` (a new city where you have no presence, so the outlet starts with few repeat customers, 30% come back)` : ''}.`
      : isNewCity
        ? `No presence in ${cityId}, setting up there costs ${BRANCH_NEW_CITY_SETUP_MULT}x the base setup (${formatMoney(base, book)} → ${formatMoney(setupCost, book)}) and the branch starts with almost no repeat customers there (30% come back).`
        : `You already trade in ${cityId}, base setup ${formatMoney(setupCost, book)}, and the branch starts with repeat customers close to the parent's rate.`
  };
}

/* Move one staff member from the parent to a branch. The member is
   REMOVED from the parent's staff list — they work at the branch now,
   not in two places at once. */
export function moveStaffToBranch(S, branchRef, staffId) {
  ensureExtendedState(S);
  migrateBusinesses(S);
  const branch = typeof branchRef === 'object' ? branchRef : findBranch(S, branchRef);
  if (!branch) return { ok: false, msg: 'No such branch.' };
  const parent = (S.career.businesses || []).find(b => b && b.id === branch.parentBusinessId);
  if (!parent) return { ok: false, msg: 'The parent business is gone.' };
  const idx = (parent.staff || []).findIndex(e => e.id === staffId);
  if (idx < 0) return { ok: false, msg: 'That person does not work at the parent business.' };
  const [emp] = parent.staff.splice(idx, 1);
  parent.employees = parent.staff.length;
  branch.staff = branch.staff || [];
  branch.staff.push(emp);
  branch.employees = branch.staff.length;
  recordJournal(S, `${emp.name} (${emp.role}) moved from ${parent.name} to the ${branch.city} branch. They work there now, not at the parent shop.`, 'career');
  return { ok: true, msg: `${emp.name} now works at the ${branch.city} branch.`, employee: emp, branch };
}

/* ------------------------------------------------------------------ *
   Opening a branch.
   ------------------------------------------------------------------ */

/* v2.17 W2 — open a branch of one TYPE. openBranch() below is the
   shop-only entry point kept for old callers; it delegates here with
   branchType 'shop' and behaves exactly as before. */
export function openBranchOfType(S, bizRef, cityId, branchTypeRaw = 'shop', opts = {}) {
  ensureExtendedState(S);
  migrateBusinesses(S);
  const type = BRANCH_TYPES[branchTypeRaw] || null;
  if (!type) {
    return { ok: false, msg: `No such branch type. Choose one of: ${Object.values(BRANCH_TYPES).map(t => t.label).join(', ')}.` };
  }
  const parent = resolveBusiness(S, bizRef);
  if (!parent) return { ok: false, msg: 'No business to branch from.' };
  if (parent.isBranch) {
    return { ok: false, msg: 'A branch cannot have its own branch. Open a new branch from the parent business, not from a branch.' };
  }
  const countryId = parent.country || S.country;
  /* v560 - A BRANCH'S MONEY IS ITS OWN COUNTRY'S. The units were quoted in the player's currency, so a Manchester branch's
     first month's rent and its set-up cost were priced in Egyptian pounds and printed with an Egyptian figure. The book is
     the parent's book, and the parent's book is where the branch keeps its accounts. */
  const book = parent.figuresCurrency || countryId;
  const knownCities = getCountry(countryId).cities || [];
  if (!cityId || !knownCities.includes(cityId)) {
    return { ok: false, msg: `Branches open in a city in ${countryNameInSentence(countryId) || countryId}. Choose one of: ${knownCities.join(', ')}.` };
  }
  /* v2.20 I4 — one branch per city, per player: any branch in the
     city blocks every type there (see hasBranchInCity). */
  if (hasBranchInCity(S, cityId)) {
    return { ok: false, msg: `You already have a branch in ${cityId}. One branch per city. Pick a city with no branch yet.` };
  }
  const costing = branchTypeSetupCost(S, parent, cityId, type.id);
  const unit = branchUnitFor(S, parent, cityId, type);
  /* v561 - A BRANCH WITHOUT A UNIT IS NOT A BRANCH. A city where nothing can be rented refuses it here, before a penny
     leaves his cash, rather than opening a branch in a house. */
  if (!unit) return { ok: false, msg: `There is no unit to rent in ${cityId} for a ${String(type.label || 'branch').toLowerCase()}. A branch trades from place.` };
  const firstRent = Number(unit.monthlyRentLocal) || 0;
  /* A franchise outlet is funded by the franchisee: you pay only the
     first month's rent. Every other type is paid from your cash. */
  /* v624 - THE RENT IS NOT TAKEN AT OPENING, SO IT IS NOT DEMANDED AT OPENING. The check asked for the setup plus a month's
     rent while the month's P&L is what charges the rent: a player short by exactly one month's rent was refused a branch he
     could afford. The franchisee case still pays the first month's rent, because that is all he pays. */
  const totalNeeded = costing.fundedByFranchisee ? firstRent : costing.setupCost;
  if ((Number(S.money?.cash) || 0) < totalNeeded) {
    return { ok: false, msg: costing.fundedByFranchisee
      ? `Opening a brand shop in ${cityId} costs ${formatMoney(firstRent, book)}. The first month's rent while it opens (the person who bought the brand shop funds the ${formatMoney(costing.setupCost, book)} fit-out). You have ${formatMoney(S.money?.cash || 0, book)}. ${costing.reason}`
      : `Opening a ${type.label.toLowerCase()} in ${cityId} costs ${formatMoney(costing.setupCost, book)} to set up, and its first month's rent (${formatMoney(firstRent, book)}) is charged with that first month. You have ${formatMoney(S.money?.cash || 0, book)}. ${costing.reason}` };
  }
  const isNewCity = costing.isNewCity;
  const revShare = isNewCity ? type.revShareNew : type.revShareHome;
  const costShare = isNewCity ? type.costShareNew : type.costShareHome;
  const repeatRate = isNewCity
    ? BRANCH_NEW_CITY_REPEAT_RATE
    : Math.max(BRANCH_HOME_REPEAT_FLOOR, (Number(parent.repeatRate ?? 0.5)) - BRANCH_HOME_REPEAT_DROP);
  const outletMonthlyRev = Math.round((parent.monthlyRev || 0) * revShare);

  /* Franchise outlet: the franchisee pays the fit-out AND an upfront
     fee (3x the outlet's monthly revenue, held in the parent's
     retained cash — never personal cash), and 5% of the outlet's
     monthly revenue every month through the existing franchiseIncome
     line. The outlet's own P&L still settles like any branch. */
  let franchisee = null;
  let franchiseFee = 0;
  let monthlyRoyalty = 0;
  if (costing.fundedByFranchisee) {
    if (!Array.isArray(parent.franchisees)) parent.franchisees = [];
    if (parent.franchisees.filter(f => f.status !== 'revoked').length >= 3) {
      return { ok: false, msg: `${parent.name} already has 3 franchisees. The most the brand can support right now.` };
    }
    franchiseFee = Math.max(10000, Math.round(outletMonthlyRev * 3));
    monthlyRoyalty = Math.max(100, Math.round(outletMonthlyRev * 0.05));
    const gender = rand(S) < 0.5 ? 'f' : 'm';
    franchisee = {
      id: nextId(S, 'fran'),
      name: pickFullName(countryId, gender, () => rand(S)),
      status: 'good', fee: franchiseFee, monthlyRoyalty,
      sinceYear: S.year, sinceMonth: S.month
    };
  } else {
    walletMove(S, -costing.setupCost, `Opened ${type.label.toLowerCase()} of ${parent.name} in ${cityId}`, 'business');
  }
  /* The branch record: same shape as any business (normalizeBusiness),
     flagged as a branch of this parent, with its TYPE stored.
     monthlyCost is OTHER costs only — the branch's share of the
     parent's other costs, written once more after seeding (seeding
     floors it at 25% of the branch's takings but never subtracts the
     wage bill: wages are charged from staff by the P&L). */
  const branch = normalizeBusiness(S, {
    id: nextId(S, 'biz'),
    typeId: parent.typeId,
    name: `${parent.name}, ${type.label} ${cityId}`,
    country: countryId,
    figuresCurrency: parent.figuresCurrency || parent.country || S.country,
    city: cityId,
    level: 1,
    maxLevel: Infinity, /* placeholder — normalizeBusiness replaces it with businessLevelCap(biz) (home = 2, rented/owned = no cap) */
    volatility: parent.volatility ?? 0.25,
    monthlyRev: outletMonthlyRev,
    monthlyCost: Math.round((parent.monthlyCost || 0) * costShare),
    capitalInvested: costing.setupCost,
    totalCapitalIn: costing.setupCost,
    repeatRate,
    mode: opts.mode === 'full_time' ? 'full_time' : 'part_time',
    staff: [],
    /* v561 - A BRANCH IS A UNIT IN A CITY WITH A RENT, exactly like its parent. It is never opened in a house: the unit
       below is resolved first, and a city with nothing to rent refuses the branch instead. */
    premises: null,
    loanId: null,
    misses: 0,
    debtLocal: 0,
    monthsLosing: 0,
    buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 },
    lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 },
    history: [],
    heirId: null,
    remote: false,
    foundedYear: S.year,
    foundedMonth: S.month,
    pricingMode: 'balanced',
    lastPL: null,
    isBranch: true,
    branchType: type.id,
    openingNote: branchCityNote(S, parent, cityId) || undefined,
    parentBusinessId: parent.id,
    manager: null,
    /* Weak-area slice A: a branch opened now is a new shop, so it builds custom, caps its counter at the
       all-in minutes an item and pays employer payroll on-costs, like a launch. */
    openingRampV1: parent.openingRampV1 === true,
    counterCapV1: parent.counterCapV1 === true,
    employerCostsV1: parent.employerCostsV1 === true,
    overheadsLocalV1: parent.overheadsLocalV1 === true,
    repeatChurnV1: parent.repeatChurnV1 === true,
    equipmentReserveV1: parent.equipmentReserveV1 === true,
    acquiredVia: 'branch',
    acquiredYear: S.year,
    acquiredMonth: S.month
  });
  seedStartingStaff(S, branch, type.staff);
  for (const employee of branch.staff) {
    employee.wageLocal = Math.round(convertCurrency(employee.wageLocal, countryId, branch.figuresCurrency, S.year));
  }
  branch.monthlyCost = Math.round((parent.monthlyCost || 0) * costShare);
  branch.employees = (branch.staff || []).length;
  S.career.businesses.push(branch);
  syncBusinessMirror(S);
  /* The franchisee joins the parent's franchise list only once the
     outlet exists — the fee lands in retained cash, not personal cash. */
  if (franchisee) {
    parent.franchisees.push(franchisee);
    franchisee.branchId = branch.id;
    parent.retainedCash = Math.round((parent.retainedCash || 0) + franchiseFee);
    recordLedgerEntry(S, 0, `Franchise fee, ${franchisee.name} paid ${formatMoney(franchiseFee, book)} to ${parent.name} for the ${cityId} outlet, held in retained cash (not personal cash)`, 'business', 'business');
  }
  /* Premises through the premises system: the type's unit, first
     month's rent charged now, lease 12 months — the same rent the
     P&L will charge every month after. */
  if (unit) {
    const rented = rentBusinessPremises(S, branch, unit.unitId);
    if (!rented.ok) {
      /* v581 - A BRANCH THAT CANNOT RENT DOES NOT FALL BACK TO A HOUSE. There is no home launch any more, so the branch is
         undone and the setup money comes back rather than leaving a shop trading from a kitchen nobody licensed. */
      const refund = Math.round(Number(costing.setupCost) || 0);
      branch.dead = true;
      const at = (S.career.businesses || []).indexOf(branch);
      if (at >= 0) S.career.businesses.splice(at, 1);
      if (refund > 0) walletMove(S, refund, `Setup refunded, ${cityId} ${type.label.toLowerCase()} of ${parent.name}: no place yet`, 'business');
      return { ok: false, msg: `The ${cityId} ${type.label.toLowerCase()} needs a ${unit.label.toLowerCase()} and the rent could not be taken: ${rented.msg} The setup money was returned.` };
    }
  }
  /* Staff moved from the parent, if asked: removed from the parent's
     list, added to the branch's. */
  const moved = [];
  for (const staffId of (opts.moveStaffIds || [])) {
    const r = moveStaffToBranch(S, branch, staffId);
    if (r.ok) moved.push(r.employee.name);
  }
  const cityNote = branch.openingNote || null;
  const hoursNote = branch.mode === 'full_time'
    ? 'You run the branch yourself full-time, about 40 hours a week.'
    : 'You run the branch yourself part-time, 18 hours a week (money taken in ×0.6). Or hire a manager for it (§2) and it runs without your hours.';
  const typeNote = type.id === 'warehouse'
    ? ' It earns little itself. Its real value is the supply chain: it cuts what every branch pays for stock by another 5%.'
    : type.id === 'kiosk'
      ? ' Cheap and small, one person, a market-stall pitch, a quarter of a shop\'s trade.'
      : franchisee
        ? ` ${franchisee.name} funds it and pays ${formatMoney(monthlyRoyalty, book)} a month in royalties (5% of the outlet's money taken in, a real P&L line).`
        : '';
  recordJournal(S, `Opened a ${type.label.toLowerCase()} of ${parent.name} in ${cityId} for ${formatMoney(costing.setupCost, book)}${costing.fundedByFranchisee ? ', paid by the person who bought the brand shop, not by you' : ''}${isNewCity ? ', a new city where you have no presence, so it costs more and starts with few repeat customers (30% come back)' : `, repeat customers start at ${Math.round(repeatRate * 100)}%`}. It has its own place (${branch.premises?.label || 'its own place'}), ${branch.staff.length} employee${branch.staff.length === 1 ? '' : 's'}${moved.length ? ` (including ${moved.join(', ')} moved from the parent)` : ''} and its own monthly P&L.${typeNote} ${hoursNote}`, 'milestone');
  return {
    ok: true,
    msg: `${type.label} of ${parent.name} open in ${cityId}, ${costing.fundedByFranchisee ? `person who bought the brand shop-funded (fee ${formatMoney(franchiseFee, book)}, royalty ${formatMoney(monthlyRoyalty, book)}/month)` : `${formatMoney(costing.setupCost, S.country)} setup`}${isNewCity ? ' (new city: 1.5x setup, repeat customers 30%)' : `, repeat customers ${Math.round(repeatRate * 100)}%`}. It settles its own P&L every month.${cityNote ? ' ' + cityNote : ''}`,
    branch,
    branchType: type.id,
    setupCost: costing.setupCost,
    baseSetupCost: costing.base,
    isNewCity,
    repeatRate,
    firstMonthRent: firstRent,
    movedStaff: moved,
    hoursNote,
    cityNote,
    fundedByFranchisee: costing.fundedByFranchisee,
    franchisee,
    franchiseFee,
    monthlyRoyalty
  };
}

/* Weak9-B: one unit resolver for the quote and the charge. The card
   priced a franchise outlet's rent off the branch type's unit while
   opening took the parent trade's first unit — two rents for one
   branch. Both read this now.
   v2.20 I4 — units are resolved in the BRANCH's city, so the first
   month's rent is a rent for that city and rentBusinessPremises
   (which checks unit city vs branch city) accepts it.
   v561 - A BRANCH OF A TRADE IS THAT TRADE'S KIND OF PLACE. A roastery's branch is a roasting room, not a small shop: the
   parent's own family is resolved first, and only a trade with no family of its own falls back to the branch type's
   unit. Parent and branch then agree about what the family's premises are. */
export function branchUnitFor(S, parent, cityId, type) {
  const countryId = parent.country || S.country;
  const book = parent.figuresCurrency || countryId;
  const parentUnits = (listCommercialPremises(S, cityId, countryId, book, parent) || []).filter(u => familyOfUnitId(u.unitId) !== 'storage');
  return parentUnits[0]
    || (listCommercialPremises(S, cityId, countryId, book) || []).find(u => u.unitId === type.premisesUnitId)
    || (listCommercialPremises(S, cityId, countryId, book) || []).find(u => u.unitId === 'comm_shop')
    || (listCommercialPremises(S, cityId, countryId, book) || [])[0]
    || null;
}

export function openBranch(S, bizRef, cityId, opts = {}) {
  return openBranchOfType(S, bizRef, cityId, (opts && opts.branchType) || 'shop', opts);
}

/* ------------------------------------------------------------------ *
   Selling / closing a branch — separately from the parent, same rules.
   ------------------------------------------------------------------ */

export function sellBranch(S, branchId) {
  ensureExtendedState(S);
  migrateBusinesses(S);
  const branch = findBranch(S, branchId);
  if (!branch) return { ok: false, msg: 'No such branch.' };
  const parent = (S.career.businesses || []).find(b => b && b.id === branch.parentBusinessId);
  const valuation = businessValuation(branch,S);
  const result = sellBusiness(S, branch.id);
  return { ...result, valuation, branchName: branch.name };
}

export function closeBranch(S, branchId, reason = 'closed') {
  ensureExtendedState(S);
  migrateBusinesses(S);
  const branch = findBranch(S, branchId);
  if (!branch) return { ok: false, msg: 'No such branch.', salvage: 0 };
  /* closeBusiness: salvage 0.5x capital, staff fired with severance
     under the country's law, salvage paid into the ledger. The parent
     business is untouched. */
  const res = closeBusiness(S, branch, reason);
  return { ...res, branchName: branch.name, city: branch.city };
}

/* A branch's P&L, through the normal monthly computation — the same
   function the settlement calls for every business. Kept as a named
   helper so the branch's own line is easy to read and test. */
export function computeBranchMonth(S, branchId) {
  const branch = findBranch(S, branchId);
  if (!branch) return null;
  return computeBusinessMonth(S, branch);
}

/* ------------------------------------------------------------------ *
   Render — the branch list for a business card.
   ------------------------------------------------------------------ */

export function renderBranchesHtml(S, biz) {
  const parent = resolveBusiness(S, biz);
  if (!parent) return '';
  const branches = listBranches(S, parent);
  /* v560 - EVERY FIGURE ON A BRANCH CARD IS THE BRANCH'S OWN MONEY. */
  const bookOf = (b) => b?.figuresCurrency || b?.country || S.country;
  const knownCities = (getCountry(parent.country || S.country).cities || []).filter(c => c !== parent.city);
  const rows = branches.length === 0
    ? `<div class="muted">No branches yet, this business trades from one place (${escHtml(parent.city)}). Open a branch in another city below; a branch in a city where you have no presence costs 1.5x to set up and starts with few repeat customers (30% come back).</div>`
    : branches.map(b => {
      const pl = b.lastPL;
      const plText = pl
        ? `Last month: money taken in ${formatMoney(pl.revenue, bookOf(b))} − costs ${formatMoney(pl.costs, bookOf(b))} − tax ${formatMoney(pl.tax, bookOf(b))} = net ${formatMoney(pl.net, bookOf(b))}`
        : 'No month settled yet. Its first P&L lands at the next monthly money count.';
      /* v2.20 merge — the branch row reads the ALLOCATED hours, not
         the intent (same rule as the card's manager line): a branch
         the owner means to run but has no hours left for says so in
         plain words, instead of claiming the owner runs it. */
      const branchAllocated = ownerHoursForBusiness(S, b);
      const branchNeed = hoursNeededForMode(b.mode);
      const managerText = b.manager
        ? `Manager: ${escHtml(b.manager.name || 'named manager')} (skill ${b.manager.skill ?? '?'}, loyalty ${b.manager.loyalty ?? '?'})`
        : b.ownerManaged === false
          ? 'No manager, nobody is running it. Hire a manager for it, or run it yourself.'
          : branchAllocated >= branchNeed
            ? `No manager, you run it yourself (${branchAllocated} hrs/week).`
            : `No manager, you mean to run it yourself, but your week is full. No hours left for it (it needs ${branchNeed} hrs/week). Hire a manager for it.`;
      return `
      <div class="item-row" style="border-bottom:1px solid var(--hatch-widget-border, #ddd);padding:6px 0;">
        <div class="item-row-main">
          <!-- v607 - THE ROW OPENS THE BRANCH. The branch's own card is a real screen, reachable from the portfolio list, but
               these rows printed the branch's figures with no way in: a player tapping the branch on the premises section got
               nothing, and the only actions left on the row were sell and close. Same action, same two ids the portfolio row
               carries, so one handler opens the card from either place. The name line is the target, not the whole row, so
               Hire a manager, Sell and Close still do their own thing. -->
          <div data-action="biz-branch" data-biz="${escHtml(parent.id)}" data-branch="${escHtml(b.id)}" style="cursor:pointer">
          <strong>${escHtml(b.name)}</strong> · ${escHtml(branchTypeLabel(b.branchType))} · ${escHtml(b.city)}
          <span class="muted">· ${(b.staff || []).length} employee${(b.staff || []).length === 1 ? '' : 's'} · repeat customers ${Math.round((Number(b.repeatRate ?? 0.5)) * 100)}% · place: ${escHtml(b.premises?.label || 'its own place')}${b.premises?.monthlyRentLocal ? ` (${formatMoney(b.premises.monthlyRentLocal, bookOf(b))}/mo)` : ''}</span>
          </div>
          <div class="muted" style="font-size:12px;">${plText}</div>
          <div class="muted" style="font-size:12px;">${managerText}</div>
          ${b.international?`<details data-panel="subsidiary_${escHtml(b.id)}"><summary>Manage company owned by another company team &amp; products</summary>${renderStaffListHtml(S,b)}${renderPricingSectionHtml(S,b)}</details>`:''}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${!b.manager ? managerShortlist(S, b).map(c => {
            /* Hiring costs one month's wage (hireManager); a button the
               cash cannot cover is locked with the figure, not tap-and-refuse. */
            const charge = Math.round(convertCurrency(c.wage, bookOf(b), S.country, S.year));
            const short = charge - (Number(S.money?.cash) || 0);
            return `<button class="btn btn-sm" data-action="biz-hire-manager" data-biz="${escHtml(b.id)}" data-person="${escHtml(c.personId || '')}" data-name="${escHtml(c.name)}" data-skill="${c.skill}" data-wage="${c.wage}" data-loyalty="${c.loyalty}" ${short > 0 ? 'disabled' : ''} title="Hire ${escHtml(c.name)} to manage ${escHtml(b.name)}, ${escHtml(formatMoney(c.wage, bookOf(b)))}/month">Hire ${escHtml(String(c.name).split(' ')[0])}, ${escHtml(c.tier)} · skill ${c.skill} · ${escHtml(formatMoney(c.wage, bookOf(b)))}/mo</button>${short > 0 ? lockReason('Not enough cash to start a manager', `Need ${formatMoney(short, S.country)} more`) : ''}`;
          }).join('') : ''}
          <button class="btn btn-sm" data-action="biz-branch-sell" data-biz="${escHtml(b.id)}">Sell (worth about ${aboutMoney(businessValuation(b,S), bookOf(b))})</button>
          <button class="btn btn-sm" data-action="biz-branch-close" data-biz="${escHtml(b.id)}">Close (money from selling parts ${formatMoney(businessSalvage(b), bookOf(b))} before leaving pay and unpaid bills)</button>
        </div>
      </div>`;
    }).join('');
  /* v2.20 I4 — one button per branch TYPE per city, and ONE branch
     per city per player: any branch in a city (this parent's or any
     other business's) blocks every type there, so a city with a kiosk
     is never offered a second shop. A blocked city gets one muted
     line saying why, not four dead buttons. The button carries
     data-branch-type — the biz-branch-open handler must pass it
     through to openBranchOfType (wiring point for the coordinator).
     A franchise outlet costs you only the first month's rent — the
     franchisee funds the fit-out. */
  const openBtns = knownCities.map(c => {
    if (hasBranchInCity(S, c)) {
      return `<div class="muted" style="font-size:12px;margin-top:4px;">${escHtml(c)}, you already have a branch there (one branch per city).</div>`;
    }
    const typeBtns = Object.values(BRANCH_TYPES).map(t => {
      const costing = branchTypeSetupCost(S, parent, c, t.id);
      const price = costing.fundedByFranchisee
        ? `person who bought the brand shop pays setup, you pay rent ${formatMoney(branchUnitFor(S, parent, c, t)?.monthlyRentLocal || 0, bookOf(parent))}`
        : formatMoney(costing.setupCost, bookOf(parent));
      return `<button class="btn btn-sm" data-action="biz-branch-open" data-biz="${escHtml(parent.id)}" data-city="${escHtml(c)}" data-branch-type="${escHtml(t.id)}" title="${escHtml(costing.reason)} ${escHtml(t.desc)}">${escHtml(t.label)} in ${escHtml(c)} (${escHtml(price)})</button>`;
    }).join(' ');
    /* Batch54 audit: every city printed its four opening buttons flat,
       so the Premises page ran past 500 visible words before the
       player had chosen a city. Each city is one tap card in the
       page — pick the city, then the kind of branch — and every
       button, price and title stays inside it. */
    const ways = Object.values(BRANCH_TYPES).length;
    const slug = String(c).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `<details class="tap-section" data-panel="branch-city-${escHtml(slug)}" style="flex:1 1 100%"><summary><span>${escHtml(c)}</span><span class="hud-pill">${ways} way${ways === 1 ? '' : 's'} to open · tap to open</span></summary><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">${typeBtns}</div></details>`;
  }).join('');
  return `
  <div class="biz-branches-section" style="margin-top:10px;">
    <h4>Branches, ${escHtml(parent.name)} (${branches.length})</h4>
    ${rows}
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">${openBtns}</div>
    <div class="muted" style="font-size:12px;margin-top:4px;">A kiosk is cheap and small; a warehouse earns little itself but cuts what every branch pays for stock by 5%; a brand shop is funded by its person who bought the brand shop, who pays you 5% of its money taken in every month. Sell or close a branch on its own. The parent keeps trading.</div>
  </div>`;
}
