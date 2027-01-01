import { LABOUR_SHARE } from '../data/marginRules.js';
import { monthIndex, stateMonthIndex } from '../core/monthIndex.js';
export const businessMonthIndex = stateMonthIndex;
import{exitWaterfall}from'./companyLiability.js';
import{equipmentLeaseClose}from'./companyEquipment.js';
import{companyVentures,initCompany,COMPANY_SECTORS,isCompanyLaunch}from './companyLifecycle.js';
import{initTech,techOfficePremises,TECH_OFFICES}from './techStartup.js';
import{benefitsCost,employerOnCost}from './businessBenefits.js';
import { businessValuation, businessSalvage } from '../data/businessValuation.js';
import { majorLabel } from '../data/degreePrograms.js';
import { varianceFor } from '../data/seasonCalendar.js';
import { cloneWorld } from '../core/cloneWorld.js';
import { applyStaffSavingsFold } from './businessMonthEffects.js';
import { anchoredMonthlyDemand, anchoredShopMonthlyDemand, referenceRotaFor, REFERENCE_ROTA_AREA, FOOTFALL_TRADES, stockShareFor, shopCeilingPerM2MonthV782, shopCeilingPerM2V783, shopSalesPerEmployeeUsdV798, getVentureCatalog, tradeGrossMarginV840, TRADE_COST_SHARE_OF_TAKINGS } from '../data/ventureCatalog.js';
import { shopLocationTerm } from '../data/propertyMarket.js';
import { itemsPerPerson, SERVICE, anchoredDoor, CONVERSION } from './companyDemandChain.js';
import { FOOTFALL_BAND } from '../data/footfallBands.js';
export { businessValuation } from '../data/businessValuation.js';
/* ============================================================================
   World Life 2.0 — Business Engine (v2.11 W1: Core, v2.14 §1: no cap)
   Multiple businesses at once (no hard cap — management capacity is
   the limit: your hours plus your managers, see businessCapacity.js),
   monthly P&L with premises rent, wages and tax on profit under the
   country's own income-tax brackets, volatility + maxLevel, era-gated
   venture list, run ops with caps and cooldowns, workload / "Stretched"
   time conflict, and the miss-1 -> fee / miss-2 ->
   warning / miss-3 -> closure chain.

   Contract (coordinator, binding):
   - S.career.businesses[] is the list; S.career.business stays a live
     mirror (= businesses[0] or null, same object reference).
   - monthlyCost = OTHER costs only (supplies, utilities, marketing).
     Wages come from biz.staff, rent from biz.premises.monthlyRentLocal.
   - P&L posts THREE ledger lines per business per month: revenue in,
     costs out (label breaks out rent + wages + other), tax out.
     Net = revenue - costs - tax. Profit lands NET of tax.
   - A business that cannot pay goes miss 1 -> late fee, miss 2 ->
     warning scene, miss 3 -> closure/repossession. Never silently frozen.
   - HOLD THE LINE (Verdant finding): Verdant's business P&L is FAKE —
     its restaurant's -$115k/yr and Pawn Shop's $7k/mo running costs
     NEVER hit personal cash. Ours is real: every pound of revenue,
     rent, wages, other costs and tax moves the ledger.
   ========================================================================== */

import { rand, clamp } from '../core/rng.js';
import { canLegallyEarnSalary } from './economyEngine.js';
import { nextId, recordJournal, recordJournalCapped, walletMove, recordLedgerEntry, queueScene, ensureExtendedState, MONTH_NAMES, branchNameCommaForm, companyStakeWorth } from '../core/schema.js';
import { REQUEST_WINDOW_MONTHS } from './deadlineGuard.js';
import { closeCollectionsDebt } from './collectionsDebt.js';
import { getCountry, countryNameInSentence, formatMoney, aboutMoney } from '../data/countries.js';
import { convertCurrency, computeMonthlyNetPay, eraSalary, eraUsdCost, eraUsdPrice, REFERENCE_YEAR } from '../data/economy.js';
import { BUSINESS_TYPES } from '../data/institutions.js';
import { V1_BUSINESS_TYPES, EXTRA_BUSINESSES } from '../data/megaCareerEduMedical.js';
/* v2.11 W2 owns businessStaff.js. It is imported here so a closure
   fires the team through the one staff function, revenue uses W2's
   teamMoraleFactor, and the Team Bonus op lifts morale through W2's
   applyStaffBonus — one morale rule, not two. */
import { openingRampShare } from './companyDemandChain.js';
import { fireAllStaff, teamMoraleFactor, applyStaffBonus, seedStartingStaff, isOwnerOperated, ensureStaffArray,staffRolesForType, roleWageLocal, splitWagesFromCostLump, otherCostsFloor, repriceStaffWagesOnce, hireBusinessEmployee } from './businessStaff.js';
import { businessOverheads } from './businessOverheads.js';
import { launchLicenceQuote } from './professionalLicences.js';
/* v2.14 §1 owns businessCapacity.js. It is imported here so launch
   gating can state the real constraint (your free hours vs a manager's
   salary), workload can skip managed businesses, the monthly tick can
   decay unmanaged businesses, and the P&L can charge the manager's
   wage and cut an unmanaged business's revenue. One-way dependency:
   businessCapacity.js never imports this file. */
import { alignBusinessBooksToCountry } from './businessLegacy.js';
import { contestedShareFor } from './rivalShare.js';
import { counterRolesFor, catalogMonth, migrateLegacyPrices , seedShelfIfNeeded, catalogItemIds, openingStockPlan, SHOP_COVER_TARGET_DAYS, SHOP_STANDING_ORDER_DAYS, settlesFromCatalog, pricingPositioningFor, shopRestockQuote, shopOwnMoney, shopShelfCoverDays, shelfValueLocal, shelfAddStock, shelfSetUnits, migrateShelfCosts, shelfSpoilageRate, SHOP_COVER_WARN_DAYS, courierFeeFor, catalogVentureId, hasFrontage } from './businessCatalog.js';
import { ownerHoursForBusiness } from './businessCapacity.js';
import { managementCapacityInfo, businessIsManaged, unmanagedRevenueMult, tickBusinessCapacityMonth, OWNER_FULL_TIME_HOURS, OWNER_PART_TIME_HOURS, OWNER_STRETCHED_HOURS } from './businessCapacity.js';
/* v2.20 I4 — the level cap is one function of the premises
   (businessPremises.js): a home business caps at level 2, a rented or
   owned unit has no cap. businessPremises.js never imports this file,
   so this import cannot cycle. */
import { staffingRequirement, playerHoldsRole } from './businessSafety.js';
import { holdsDegree } from './qualifications.js';
import { vatQuote, settleCapitalGain } from './taxDepth.js'; /* Weak29-A */
import { shopPayrollV780, businessLevelCap, homeAllowedForType, launchRotaCapacity, listCommercialPremises, ensurePremisesSize, rentBusinessPremises, familyOfUnitId, houseBusiness, unitFamiliesFor, placeBusinessInUnit, launchOpeningRoster, isCounterTrade, launchUnitFor, catalogReferenceUnit, unitStreet } from './businessPremises.js';
import { applyShopCeiling } from './shopDemand.js';
/* v2.20 I3 — the manager wage estimate on the launch screen comes from
   the same tier-scaled curve the shortlist asks on (businessManager.js),
   never from the flat staff-role rate. No cycle: businessManager.js
   never imports this file. */
import { managerWageRangeForVenture, managerWageForBusiness, businessSizeTier } from './businessManager.js';

/* Weekly hours a business needs from its owner, by mode — ONE
   definition, owned by businessCapacity.js (the allocation walk).
   These aliases keep the old names working for existing importers. */
export const BUSINESS_FULL_TIME_HOURS = OWNER_FULL_TIME_HOURS;
export const BUSINESS_PART_TIME_HOURS = OWNER_PART_TIME_HOURS; /* part-time = 18 hrs/week, exactly */
export const BUSINESS_STRETCHED_HOURS = OWNER_STRETCHED_HOURS;
/* Revenue multipliers shared with the launch list and the P&L, so the
   cost figures the player sees before launching are the same rule the
   P&L charges after. v2.17: no estimate is shown before launch. */
export const BUSINESS_PART_TIME_REV_MULT = 0.6;
/* v689 - what a stock trade spends beyond the stock itself, as a share of its takings: the reference pitch's own 1,522 on
   the 39,530 the pitch is priced at, 3.85%. Read off the reference rung and applied to takings at every rung, so a 6 m2 pitch
   and a 45 m2 shop pay the same share and the pitch's own figure is exactly what it was. */
/* v876 - the rate has one home, in ventureCatalog, where the named-line writer can read it; re-exported here because this
   file's callers import it from here. */
export { TRADE_COST_SHARE_OF_TAKINGS };

/* The share of a full-time wage bill an owner-run part-time shop pays: the hours ratio, from the two constants. */
/* v669 RULING (parent, 4 Dec 2026): PART TIME IS CUT ONCE. A footfall shop launched now already opens a smaller rota in part time
   (launchOpeningRoster scales the coverage by the same 18/40), so its roster is the part-time roster and paying it at 18/40 again
   cut the wage bill twice (egy cafe part time: 13,275 = 3 heads x 18/40, where one cut gives 22,590 for 5 heads x 0.45 or the
   3-head roster at full pay). Shops launched with demandAnchorV656 (the footfall trades: cafe, roastery, bakery, restaurant, salon,
   retail) pay their roster as hired; every other trade and every shop already on the books keeps the factor, because their
   rosters are not priced by mode. */
/* THE RIVAL'S CUT, IN ONE PLACE. A shop with no block, no rival, or every customer already its own loses nothing. */
function rivalLostShare(S, biz) {
  try { return Number(contestedShareFor(S, biz)?.lost) || 0; } catch (_e) { return 0; }
}
export function partTimeWageFactor(biz) {
  if (biz && (biz.demandAnchorV656 === true || biz.rotaByModeV673 === true)) return 1;
  /* v8xx - THE PAYROLL CUT ASKS THE QUESTION THE DOOR CUT ASKS (v806). The 18/40 factor is the owner's shorter week, and it was
     applied to the whole wage bill of any part-time shop without a manager - so a shop whose roster covers the counter paid
     45 per cent for full hours worked. The roster that covers the counter is paid as hired; the factor stands only where
     nobody is serving and the owner's shorter week really is the shop's hours. Same rule as the door: counterRolesFor, not
     staff.length, so a cleaner on the payroll is not a person serving. Parent ruling, 11 Dec 2026. */
  const counterCovered = !!biz?.manager || counterRolesFor(biz).length > 0;
  return (biz && biz.mode === 'part_time' && !counterCovered) ? BUSINESS_PART_TIME_HOURS / BUSINESS_FULL_TIME_HOURS : 1;
}
export const BUSINESS_HOME_REV_MULT = 0.8;
export const BUSINESS_SETTLED_REV_CALIBRATION = 1.3;
/* Part-time other costs: a business run 18 hours a week buys less
   stock, uses less power and spends less on marketing — most of the
   "other" costs vary with how much the business actually trades. 0.75,
   not 0.6, because some of it (insurance, licences, subscriptions) is
   fixed. Without this, part-time lost money for 49 of 52 ventures — a
   side business that can never pay is not a real choice, it is a trap. */
export const BUSINESS_PART_TIME_COST_MULT = 0.75;

/* Absolute month index: one helper in core/monthIndex.js (Phase 5). */

function monthYearLabel(S, idx) {
  const y = Math.floor(idx / 12);
  const m = idx - y * 12;
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[Math.max(0, Math.min(11, m - 1))]} ${y}`;
}

/* ------------------------------------------------------------------ *
   Industry (drives the run-op labels — a restaurant "Refreshes its
   Menu", a tech studio "Launches a Feature", a shop "Runs a Promotion").
   ------------------------------------------------------------------ */
export function industryForBusiness(typeId, label = '') {
  const hay = `${String(typeId || '')} ${String(label || '')}`.toLowerCase();
  if (/clinic|pharmacy|dental|vet|physio|diagnostic|lab|medical|health/.test(hay)) return 'health';
  if (/caf|restaurant|bakery|roastery|food|fruit/.test(hay)) return 'food';
  if (/software|saas|ai_|tech|cyber|ecommerce|e-commerce|mobile_shop|digital/.test(hay)) return 'tech';
  if (/retail|shop|store|bookstore|fashion|boutique|market/.test(hay)) return 'retail';
  return 'services';
}

const RD_LABEL_BY_INDUSTRY = {
  food: 'Refresh Menu',
  tech: 'Launch Feature',
  retail: 'Run a Promotion',
  services: 'New Service Line',
  health: 'New Treatment'
};

export function businessOpLabel(biz, opId) {
  const ind = industryForBusiness(biz?.typeId, biz?.name);
  if (opId === 'rd') return RD_LABEL_BY_INDUSTRY[ind] || 'New Service Line';
  if (opId === 'bonus') return 'Team Bonus';
  if (opId === 'pricing') return 'Premium / Value Positioning';
  return opId;
}

export const BUSINESS_OP_COOLDOWNS = { rd: 12, bonus: 3, pricing: 1 };

export function normalizeBusinessOpId(raw) {
  if (raw === 'rd_quality' || raw === 'rd') return 'rd';
  if (raw === 'staff_bonus' || raw === 'bonus') return 'bonus';
  return 'pricing';
}

export function businessOpCost(S, biz, opId) {
  if (opId === 'rd') return Math.max(500, Math.round((biz.monthlyRev || 0) * 0.65));
  if (opId === 'bonus') return Math.max(300, Math.round((biz.monthlyCost || 0) * 0.35));
  return 0; /* pricing: repositioning costs nothing but time (1-month cooldown) */
}

export function businessOpEffectText(opId) {
  if (opId === 'rd') return '+14% money taken in for 12 months';
  if (opId === 'bonus') return '−5% other costs for 3 months';
  return 'Toggle between premium and value positioning (modelled): premium takes up to +9% money in where the counter and shelf can serve it, at +3% costs, and repeat customers drift away; value takes −7% money in at −3% costs and brings repeat customers back';
}

export function businessOpInfo(S, biz, opIdRaw) {
  const opId = normalizeBusinessOpId(opIdRaw);
  const now = businessMonthIndex(S);
  const last = Number(biz.lastOpUsed?.[opId] ?? -9999);
  const cd = BUSINESS_OP_COOLDOWNS[opId] || 1;
  const monthsLeft = Math.max(0, cd - (now - last));
  /* v2.20 I2 — the food "Refresh Menu" and retail "Run a Promotion"
     run-ops are REMOVED: the Decisions tab holds the real one (a food
     decision at 8% of revenue, not a run-op at 65% of revenue), and
     the two prices contradicted each other in Elsayed's playtest
     (13,585 vs 1,672 for the same action). The op can no longer run
     — runBusinessOp refuses it through info.available — and the
     locked pill names the replacement instead of a date. */
  if (opId === 'rd') {
    const ind = industryForBusiness(biz?.typeId, biz?.name);
    if (ind === 'food' || ind === 'retail') {
      return {
        id: opId,
        label: businessOpLabel(biz, opId),
        cost: 0,
        effect: ind === 'food'
          ? 'Removed: refresh the menu from Decisions below (the real decision, one price).'
          : 'Removed: run a sale from Decisions below (the real decision, one price).',
        cooldownMonths: cd,
        available: false,
        availableInMonths: 0,
        nextAvailableLabel: 'Removed: see Decisions',
        removed: true
      };
    }
  }
  return {
    id: opId,
    label: businessOpLabel(biz, opId),
    cost: businessOpCost(S, biz, opId),
    effect: businessOpEffectText(opId),
    cooldownMonths: cd,
    available: monthsLeft <= 0,
    availableInMonths: monthsLeft,
    nextAvailableLabel: monthsLeft > 0 ? monthYearLabel(S, now + monthsLeft) : 'Available now'
  };
}

/* ------------------------------------------------------------------ *
   Venture catalogue: all three tables merged, era-filtered, deduped.
   BUSINESS_TYPES first, then EXTRA_BUSINESSES, then V1 rows.
   ------------------------------------------------------------------ */
function normalizeVentureRow(b, source) {
  if (source === 'v1') {
    const capUsd = Math.max(2500, Math.round((b.startupEGP || 600000) / 50));
    const revUsd = Math.max(800, Math.round((b.baseRevenueEGP || 150000) / 50));
    const costUsd = Math.max(400, Math.round((b.monthlyOverheadEGP || 65000) / 50));
    return {
      id: b.id, label: b.label, desc: b.desc || '',
      capitalUsd2026: capUsd, monthlyRevUsd2026: revUsd, monthlyCostUsd2026: costUsd,
      /* v768 - A V1 ROW'S MONEY IS EGYPTIAN, AND IT IS CARRIED AS WRITTEN. The three figures above divide the row's EGP by a fixed
         50, and v2.18 then converted that USD figure into the trading country at the game's own rate and multiplied it by a wage
         ratio that is itself relative to Egypt: two nominal conversions in opposite directions plus a real one. The originals ride
         with the row so the pricing below converts them once. */
      baseCurrency: 'egy', baseCapitalEgp: b.startupEGP, baseRevEgp: b.baseRevenueEGP, baseCostEgp: b.monthlyOverheadEGP,
      reqMajor: b.requiresDegree || b.reqMajor || null,
      volatility: (typeof b.volatility === 'number' ? b.volatility : 0.25),
      maxLevel: b.maxLevel || Infinity, /* v2.17 W2: no ceiling — a level can keep growing */
      from: b.from || 1960, to: b.to || null,
      industry: industryForBusiness(b.id, b.label),
      /* v682 - the trade's own statement that its takings come from the floor it stands on; carried through from the row */
      demandFromFloor: b.demandFromFloor === true
    };
  }
  return {
    id: b.id, label: b.label, desc: b.desc || '',
    capitalUsd2026: b.capitalUsd2026, monthlyRevUsd2026: b.monthlyRevUsd2026,
    monthlyCostUsd2026: b.monthlyCostUsd2026,
    reqMajor: b.reqMajor || null,
    volatility: (typeof b.volatility === 'number' ? b.volatility : 0.25),
    maxLevel: b.maxLevel || Infinity, /* v2.17 W2: no ceiling — a level can keep growing */
    from: b.from || 1960, to: b.to || null,
    /* v682 - the trade's own statement that its takings come from the floor it stands on; carried through from the row */
    demandFromFloor: b.demandFromFloor === true,
    /* THE OWNER IS THE CREW. An owner-operated row hires nobody and opens in the smallest tier its format
       names; the flag has to survive this normalisation or every reader downstream sees an ordinary trade. */
    ownerOperated: b.ownerOperated === true,
    industry: industryForBusiness(b.id, b.label)
  };
}

/* Weak7-B: THE CATALOGUE IS A FUNCTION OF THE YEAR ALONE. The three
   tables and the company rows are static data; the only state read is
   S.year, for the era filter and the tech founder's 1985 gate. Yet
   every findVentureRow - inside every press, every unit resolution,
   every month settle that asks what trade this is - rebuilt all 65
   rows, regex industry and all. The list is built once per year and
   handed out as copies, so a caller writing on its row writes on its
   own copy, exactly as when every call built fresh rows. */
const _ventureListByYear = new Map();
export function listAllBusinessVentures(S) {
  const year = S && S.year;
  let cached = _ventureListByYear.get(year);
  if (!cached) {
    const seen = new Set();
    const list = [];
    const pushRow = (row) => {
      if (seen.has(row.id)) return;
      if (row.from && year < row.from) return;
      if (row.to && year > row.to) return;
      seen.add(row.id);
      list.push(row);
    };
    for (const b of (BUSINESS_TYPES || [])) pushRow(normalizeVentureRow(b, 'modern'));
    for (const eb of (EXTRA_BUSINESSES || [])) pushRow(normalizeVentureRow(eb, 'modern'));
    for (const vb of (V1_BUSINESS_TYPES || [])) pushRow(normalizeVentureRow(vb, 'v1'));
    list.unshift(...companyVentures(S));
    if(year>=1985)list.unshift({id:'tech_founder',label:'Tech startup',desc:'Start solo at home. Pick a niche, build and release a product, then earn paying users.',capitalUsd2026:2500,monthlyRevUsd2026:5000,monthlyCostUsd2026:150,reqMajor:null,volatility:0,maxLevel:Infinity,from:1985,industry:'tech'});
    if (_ventureListByYear.size > 80) _ventureListByYear.clear();
    cached = list;
    _ventureListByYear.set(year, cached);
  }
  return cached.map(row => ({ ...row }));
}

/* v817 - WHAT A TRADE WITH NO FRONTAGE IS WORTH A MONTH, FROM ITS OWN ROW. The footfall anchor is turnover per head times the
   trade's reference rota, and it returns 0 for a trade with no door (v664). A studio's row is its market: the monthly revenue
   the trade is filed at (monthlyRevUsd2026, USD of 2026), converted by the one FX function the rest of this file uses, is what
   that trade is worth a month at reference. No figure is invented here; it is the row's own. */
function studioMonthlyDemandLocal(S, biz) {
  try {
    const row = findVentureRow(S, biz && biz.typeId);
    const usd = Number(row && row.monthlyRevUsd2026) || 0;
    if (!(usd > 0)) return 0;
    return Math.round(convertCurrency(usd, 'usa', (biz && biz.country) || S.country, S.year));
  } catch (_) { return 0; }
}
export function findVentureRow(S, typeId) {
  return listAllBusinessVentures(S).find(b => b.id === typeId) || null;
}

export function countVentureRows() {
  const seen = new Set();
  let total = 0;
  for (const t of [BUSINESS_TYPES, EXTRA_BUSINESSES, V1_BUSINESS_TYPES]) {
    for (const b of (t || [])) { if (!seen.has(b.id)) { seen.add(b.id); total += 1; } }
  }
  return total;
}

/* ------------------------------------------------------------------ *
   v2.18 W4 — venture repricing per country.
   THE DEFECT. The venture rows are Egypt-calibrated (v2.11 data: the
   V1 rows are Egypt EGP / 50, the modern rows are USD figures that are
   only viable at Egypt's wage level). evaluateBusinessLaunch converted
   them with convertCurrency — a pure FX conversion — so a venture's
   takings in a country are just its Egypt takings at the exchange
   rate. But the wage bill is NOT converted: roleWageLocal pays the
   country's REAL staff pay (role factor x the country's monthly MID
   salary). In Egypt the two agree (mid pay is ~$358/month in 2026, so
   takings of 14.5 mid-salaries cover a wage bill of ~2.15 of them);
   in a high-wage country they do not. Measured before the fix (2024,
   the distribution harness's year): a USA cafe takes in $5,200/month
   and its 3-person starter team (barista + waiter + manager) costs
   $13,717/month — wages 2.6x takings, dead in month 2, every time.
   A UAE cafe takes in 19,097 AED/month against a 40,850 AED wage
   bill. Only 8 of 48 ventures are launchable in the USA, 17 of 48 in
   the UAE (and the distribution script's 0-of-13 UAE figure was its
   'are' id falling back to Egypt wages with USD takings — fixed at the
   v2.18 merge: the harness now lists the real 'uae' id, re-run in v2.19
   at 100 lives / 100 launched, failure 9.0%, breakout 70.0%, UAE 12
   launched / 0 dead / 10 broke out; see tests/v219-w3-verify.mjs).
   THE RULE. A venture's three money figures (capital, monthly
   takings, monthly other costs) scale with the country's real wage
   level: the ratio of the country's monthly MID salary to Egypt's,
   both in USD at the game year, built from the game's own machinery
   only — eraSalary on the per-country salary tiers, convertCurrency
   for the common currency. No new FX table, no new wage table, and
   the salary tiers themselves are untouched. The wage bill is already
   the country's real staff pay, so scaling takings by the same ratio
   keeps the wage share — and therefore the margin — a venture has in
   Egypt, in every country. Egypt's ratio is exactly 1 by
   construction (the same computation on both sides), so Egypt
   numbers do not move at all. Rent is NOT scaled: it is already the
   country's real rent (eraSalary on rentStandard), and the manager
   wage estimate is already real-local too.
   Consequence to be honest about: the absolute takings look large in
   rich countries (a USA cafe takes in ~$99,000/month in 2026) —
   because the venture is defined as the same RELATIVE size as its
   Egypt original (about 14.5 local mid-salaries of takings a month),
   not as a fixed dollar shop. What is preserved is the economics:
   the wage share, the payback period and the margin.
   GUARDS. An unknown country id gets scale 1 (no repricing — a bad
   id can never inflate a price). A degenerate ratio (Turkey before
   2000: the game's own CPI/FX machinery prices the old lira at ~$0,
   so the mid salary in USD comes out 0) falls back to the 2026
   ratio; if that is degenerate too, scale 1. The [0.05, 50] clamp
   never binds on real data (measured ratios run 0.88–22.5 across
   countries and eras) — it only stops a degenerate ratio from
   zeroing or exploding a price.
   ------------------------------------------------------------------ */
export function ventureWageScale(countryId, year = 2026) {
  const y = Number(year) || 2026;
  const cObj = getCountry(countryId);
  if (!countryId || cObj.id !== countryId) return 1;
  const midUsdAt = (yy) => {
    const mid = eraSalary(getCountry(countryId).annualSalaryTiers2026.mid / 12, countryId, yy);
    const midEgy = eraSalary(getCountry('egy').annualSalaryTiers2026.mid / 12, 'egy', yy);
    const usd = convertCurrency(mid, countryId, 'usa', yy);
    const usdEgy = convertCurrency(midEgy, 'egy', 'usa', yy);
    if (!Number.isFinite(usd) || !Number.isFinite(usdEgy) || usd <= 0 || usdEgy <= 0) return NaN;
    return usd / usdEgy;
  };
  let scale = midUsdAt(y);
  if (!Number.isFinite(scale) || scale <= 0) scale = midUsdAt(2026);
  if (!Number.isFinite(scale) || scale <= 0) return 1;
  return Math.min(50, Math.max(0.05, scale));
}

/* One place for a venture row's three money figures in local
   currency, so the launch screen, the launch itself and a business
   for sale all price the same venture the same way. v2.20 I3: other
   costs are floored at 25% of the takings — a venture whose row cost
   is a joke number next to its takings gets a real other-costs line
   instead of one the P&L then reads as ~nothing. Measured Egypt 2022
   the floor never binds (every row's own cost is already >= 25% of
   its takings); it only guards degenerate data. */
/* Labour as a share of takings, from published benchmarks (sources in the commit notes): independent cafe 28-35% (Dripos, UK PL Coffee Shop Consulting), hair salon 40-55% (Go By The Numbers, Tangled Data), gym payroll median 38.4% (Health & Fitness Association 2025). Restaurant uses the cafe figure. GAME DESIGN: the midpoint of each range, and a 10% margin before the owner's own pay. The launch rows are priced at Egypt's level and then scaled by the wage ratio, which left a US cafe at 99k a month, 5 times a real one, and a staff bill far below a real labour share. Pricing takings from the starter wage bill keeps every country at the same labour share. */
/* v2.22 GAME DESIGN (mine, tuned, not source-verified): software_studio
   joins the labour-share pricing. A software consultancy is its people —
   payroll is ~55-65% of revenue for small services firms; the old path
   priced its takings from the USD row x the country wage ratio, which
   booked a 3-person US studio ~$190k/month (~$1M/yr per consultant,
   2-5x a real one; real indie consultancies bill $150-250k/yr per
   head). Pricing takings from the starter wage bill like the other
   service types lands it at ~$150k/yr billed per consultant for a
   small US team — inside the real indie range ($150-250k/yr per
   head). */
export const VENTURE_LABOUR_SHARE = LABOUR_SHARE; /* one definition: src/data/marginRules.js */
/* KNOWN GAP (2026-11 review, disclosed not fixed): these are US labour
   shares, and the derivation below INVERTS them into takings
   (homeTakings = wageBill / share). In Egypt real cafes run labour at
   roughly 10-18% of revenue (cheap labour, imported-menu prices), so
   the same 3 staff would realistically support about 2x the derived
   takings (measured Egypt cafe: wage bill 43k EGP/mo -> derived
   takings 168k/mo; a real 3-staff Cairo cafe does 300-400k). The
   error is conservative (cafes too SMALL, never overpaying): owner-run
   Egypt nets ~17.6k EGP/mo over 12 played months with real
   volatility, manager-run ~2% pre-tax (matches the published 5%
   average the 0.02 override is tuned to). A country-aware share would
   roughly double Egyptian cafe scale and owner income — a
   player-visible balance change that is the game author's call, so it
   is documented here, not taken. */
export const VENTURE_MARGIN_BEFORE_OWNER = 0.10;
/* GAME DESIGN (mine, tuned near sourced ranges, not source-verified): cafe and restaurant keep a 2% margin before the owner (default 10%). Published pre-tax margins are about 5% on average (National Restaurant Association via Grubhub and Toast), 3-5% full service, 6-9% quick service, 0-15% overall; the 10% default left a manager-run cafe at 15-21% pre-tax in year 1. */
/* v2.22 GAME DESIGN (mine, tuned, not source-verified): a software
   consultancy's non-labour overhead is light (cloud, tools, licenses —
   no inventory, no fit-out), so the formula is allowed to ask for a
   25% operating margin before the owner's take (software agencies run
   11-13% net, top decile 30-35% — source cited in
   tests/v221-professional-margins.test.js) and other costs land at 20%
   of takings. With the default 10% the formula demanded 35% overhead
   and every manager-run seed bled. Net effect: owner-run nets well
   for a 3-person team; manager-run is thin until the team grows past
   the manager's cost — the shape of a real small consultancy. */
export const VENTURE_MARGIN_OVERRIDE = { cafe: 0.02, restaurant: 0.02 };
export function labourShareRepricing(bp, pricing, wageBillLocal) {
  const share = VENTURE_LABOUR_SHARE[bp && bp.id];
  if (!share || !(wageBillLocal > 0)) return pricing;
  const homeTakings = wageBillLocal / share; /* a new venture starts run from home, which books BUSINESS_HOME_REV_MULT of its takings: calibrate the labour share to what the first months really sell */
  const revLocal = Math.round(homeTakings / BUSINESS_HOME_REV_MULT);
  const k = Math.max(0.25, Math.min(2, revLocal / Math.max(1, pricing.revLocal)));
  /* v2.22: on the labour-share path the formula below IS the real
     other-costs line, so the degenerate-row floor (25% of takings) does
     not apply — for a consultancy it would force ~31% overhead where
     the real figure is 10-20% (cloud, tools, licenses; no inventory,
     no fit-out, working from home). A 12% floor still guards a row
     whose share+margin add up to nonsense. Only binds for types whose
     formula asks for less than the old floor (today: software_studio). */
  return { ...pricing, revLocal, wageBillLocal: Math.round(wageBillLocal), capitalLocal: Math.round(pricing.capitalLocal * k), costLocal: Math.max(Math.round(homeTakings * 0.12), Math.round(homeTakings * (1 - share - (VENTURE_MARGIN_OVERRIDE[bp.id] ?? VENTURE_MARGIN_BEFORE_OWNER)))) };
}
/* v2.21 GAME DESIGN (mine): the venture rows are USD 2026 figures. Converted at a year's exchange rate they track the currency, but the wage bill tracks local pay, and Egypt's pay in USD moved a lot (devaluations), so a venture's margin swung with the start year (measured manager-run year-1 pre-tax, Egypt: bakery 27% in 1995, -10% in 2010, 1% in 2033). Takings, capital and other costs are now also multiplied by Egypt's mid salary in USD that year over the same in 2026, so they follow pay (an anchor of 2026, so 2026 is exactly 1). Applies to ventures priced from now on; a business already running keeps its stored figures. */
export function ventureEraFactor(year = 2026) {
  const y = Number(year) || 2026;
  const usd = (yy) => { const m = eraSalary(getCountry('egy').annualSalaryTiers2026.mid / 12, 'egy', yy); return convertCurrency(m, 'egy', 'usa', yy); };
  /* v778 - THE DENOMINATOR IS THE YEAR THE ROW IS WRITTEN IN, WHICH IS 2026, NOT 2025. The comment above this function has said
     "an anchor of 2026, so 2026 is exactly 1" since v2.21, and the code divided by 2025: playing 2026 therefore multiplied every
     venture row by the one-year step to 2026 (1.0701 in dollars) for no reason, and an era factor's only job is to take a figure
     denominated in one year and express it in the year being played. Rows are 2026 figures - the fields are named ...Usd2026 and
     REFERENCE_YEAR is 2026 - so the ratio is level(played) over level(2026), and played in its own reference year a row returns
     itself exactly. That is the invariant tests/v768 asserts. */
  const f = usd(y) / usd(REFERENCE_YEAR);
  return Number.isFinite(f) && f > 0 ? Math.min(4, Math.max(0.1, f)) : 1;
}
/* v770 - THE ERA FACTOR IS NOT A PRICE INDEX, AND AN EGYPTIAN ROW TRADED IN EGYPT NEEDS ONE.
   ventureEraFactor measures Egypt's mid salary in DOLLARS in the year against 2025: 360 EGP at 1990's rate of 1.55 is 232 dollars,
   16,480 at 2025's 49.23 is 335, and 232/335 is the 0.694 it returns for 1990. Egypt's wage in dollars barely moved across those
   thirty-five years; its wage in Egyptian money moved 45.8 times. So a row written in Egyptian money, traded in Egypt, was being
   deflated by 0.694 for 1990 when the money it is written in had moved 45.8 times, and a 1990 Egyptian accounting firm came out
   earning 347 months of a 1990 salary against the 10.8 the era model is supposed to hold (tests/v221-venture-era-scale.test.js).
   The old code got this right by accident: it divided the row by a fixed 50 and multiplied by the year's exchange rate, and the
   rate supplied the deflation. v768 removed the double conversion and removed the only thing doing that job, so this restores it
   from the price level itself.
   IT APPLIES ONLY WHERE THE CONVERSION IS AN IDENTITY - a row written in Egyptian money and traded in Egypt. Where the money is
   converted into another country the exchange rate still carries the Egyptian price level into that country's money, and putting
   this factor on top would deflate twice. Rows written in dollars keep the dollar factor, which is what it was written for. */
export function localEraFactor(countryId, year = 2026) {
  const c = getCountry(countryId);
  if (!c || c.id !== countryId) return 1;
  const mid = c.annualSalaryTiers2026 && c.annualSalaryTiers2026.mid ? c.annualSalaryTiers2026.mid / 12 : null;
  if (!mid) return 1;
  const now = eraSalary(mid, countryId, Number(year) || 2026);
  /* v778 - same fault, same fix: the denominator is the row's own reference year. Dividing by 2025 multiplied an Egyptian row traded
     in Egypt by 1.2136 at 2026, which put a 120,000 row at 145,631 and made v768's "priced at its own row" false by a different
     route than the one v768 removed. */
  const base = eraSalary(mid, countryId, REFERENCE_YEAR);
  const f = now / base;
  return Number.isFinite(f) && f > 0 ? Math.min(100, Math.max(0.01, f)) : 1;
}
/* v558 - the conversion lives in catalogPrice.js so the Products card and the settled month cannot drift apart. */
export { catalogLocalPrice } from './catalogPrice.js';
import { catalogLocalPrice, catalogPriceLocal } from './catalogPrice.js';
/* v577 - the same pricing for a country that is not the player's: a shop abroad is priced at its own country's pay and
   costs, not Egypt's. */
/* v768 - A VENTURE'S BASE REVENUE IS MULTIPLIED BY A WAGE RATIO THAT IS ITSELF RELATIVE TO EGYPT.
   That is the error, in one sentence. A v1 row's takings are Egyptian money - 120,000 EGP a month for the retail shop. The row was
   normalised by dividing that by a fixed 50 into dollars, v2.18 then converted those dollars into the trading country at the game's
   own rate, and multiplied the result by the country's mid salary over Egypt's. For Egypt itself the fixed 50 and the game's 55.83
   are two nominal conversions in opposite directions, so the Egyptian shop was priced 143,388 EGP against its own row's 120,000; for
   New York the same arithmetic multiplied a figure already in dollars by 20.4, and a six square metre stall was priced at 48,967
   dollars a month. Wages are real local wages; the rest of the row is Egyptian money. So the row is converted ONCE, from the money
   it was written in, at the game's own rate, and the era factor is the only thing left on top.
   WHAT THIS DOES NOT TOUCH: wages (roleWageLocal, which are local money already), the labour-share rows whose takings are built from
   their own wage bill, and every business already trading, which keeps the figures it was launched with. */
const rowBase = (bp, egp, usd) => (bp && bp.baseCurrency === 'egy' && Number(egp) > 0 ? Number(egp) : Number(usd) || 0);
const rowCurrency = (bp) => (bp && bp.baseCurrency === 'egy' ? 'egy' : 'usa');
/* THE WAGE RATIO STAYS, AND IT IS THE MODEL. Removing it was measured, not argued: with the ratio gone from the money rows, 39 of 50
   trades in the United States and 33 of 50 in Japan went from profitable to loss-making, because the ratio is the only thing in the tree
   that scales an Egyptian takings row to a country with different wages at all. A New York law firm fell from 121,888 of takings to
   5,616 and lost 9,174 a month. Honest and playable beats honest and empty (parent ruling, 6 Dec 2026, the same rule that put Britain
   back on its modelled volume rate), so the ratio stays and the CARD SAYS SO, in the same register as the rent basis note:
     "This trade's takings are modelled from an Egyptian baseline scaled by this country's wage level. They are not a survey of what
      this trade earns here."
   What changes here is what was actually wrong: the money is converted ONCE from the currency the row was written in, and the floor
   factor is anchored at the trade's own 45 m2 shop instead of the 6 m2 stall. */
export function ventureLocalPricingIn(S, bp, countryId) {
  const country = countryId || S.country;
  const from = rowCurrency(bp);
  /* v770 - see localEraFactor: the identity conversion is the one case the exchange rate used to deflate for us. */
  /* v787 - A ROW READ IN A PAST YEAR OUTSIDE ITS OWN COUNTRY IS BROUGHT TO THAT YEAR IN ITS OWN PRICE LEVEL FIRST, and only
     then converted. v768's own principle is that a row is converted once, in the money it was written in; this path was
     converting a 2026 Egyptian amount at the reading year's exchange rate and then multiplying by the DOLLAR era factor,
     so Egypt's own deflator was never applied and a historical exchange rate did its work instead. The size of the error is
     the exchange rate's, not the era's: 55,000 EGP - a fruit stall's month - buys 768 pounds at the 2026 rate and 10,402 at
     the 1998 rate, 13.5 times more, so the same stall read in Britain 1998 took 81,831 where Britain 2026 takes 10,533. A
     row written in 2026 Egyptian money has to be brought to the reading year in Egypt's price level (localEraFactor of the
     row's OWN country) and converted at that year's rate; the wage ratio then does the country scaling, and the dollar era
     factor has no business here because the era has already been applied in the country the row was written in. The
     identity path (a row read in its own country) is untouched: it is the one his own shops take. */
  const sameCountry = from === country;
  const rowEra = sameCountry ? localEraFactor(country, S.year) : localEraFactor(from, S.year);
  const scale = ventureWageScale(country, S.year) * (sameCountry ? rowEra : 1);
  const rowMoney = (amount) => sameCountry ? Number(amount) || 0 : Math.round((Number(amount) || 0) * rowEra);
  const revLocal = Math.round(convertCurrency(rowMoney(rowBase(bp, bp.baseRevEgp, bp.monthlyRevUsd2026)), from, country, S.year) * scale);
  return {
    scale, /* the wage ratio times the era factor, and the card says what it is */
    capitalLocal: Math.round(convertCurrency(rowMoney(rowBase(bp, bp.baseCapitalEgp, bp.capitalUsd2026)), from, country, S.year) * scale),
    revLocal,
    costLocal: Math.max(otherCostsFloor(revLocal), Math.round(convertCurrency(rowMoney(rowBase(bp, bp.baseCostEgp, bp.monthlyCostUsd2026)), from, country, S.year) * scale))
  };
}
export function ventureLocalPricing(S, bp) {
  return ventureLocalPricingIn(S, bp, S.country);
}

/* ventureLocalPricing, then the labour-share repricing for the types that have a published labour share. Launch and purchase both call this so a venture costs the same founded or bought. */
export function ventureRepriced(S, bp) {
  const launchCountry = launchCountryFor(S, bp);
  /* Margin rules (Elsayed, 8 Dec 2026): one payroll/takings pair. Labour share is the wage bill of the roster the launch actually hires, divided by home takings (revLocal x BUSINESS_HOME_REV_MULT). Pricing from a different first-three-roles bill made the quoted share a different shop's share. */
  let wageBill = 0;
  if (bp && VENTURE_LABOUR_SHARE[bp.id]) {
    try {
      const pricing0 = ventureLocalPricing(S, bp);
      const plan = launchOpeningRoster(S, bp.id, { areaM2: 45, mode: 'full_time', runBy: 'self', floorTrim: true, country: launchCountry, monthlyRev: pricing0.revLocal, capitalInvested: pricing0.capitalLocal });
      const roles = Array.isArray(plan?.roles) ? plan.roles : [];
      wageBill = roles.reduce((sum, role) => sum + roleWageLocal(S, role, launchCountry, { typeId: bp.id }), 0);
    } catch (_) { wageBill = 0; }
  }
  const priced = labourShareRepricing(bp, ventureLocalPricing(S, bp), wageBill);
  /* Weak-area slice A (cafe balance): CAPITAL IS PRICED FOR THE SHOP THAT OPENS, NOT THE SMALLER SHOP
     THE LABOUR SHARE DESCRIBES. A footfall shop settles on its anchored door (ventureCatalog: turnover
     per full-time head at the trade's reference rota), which in a cheap-labour country is two to eight
     times the takings the labour-share repricing derives from its wage bill - measured cafe, anchor over
     revLocal: Saudi 2025 1.66, Brazil 2025 3.38, Japan 1965 7.34, India 1965 14.22. The startup capital
     was scaled to the smaller figure (and clamped at twice the row), so the owner bought an eight-head
     door's trade for a two-head shop's fit-out and the first year repaid the opening bill several times
     over. The row itself states what a shop of this trade costs to open against what it takes: cafe
     18,000 of capital on 5,200 a month, 3.46 months of takings. Where the anchored door is the bigger
     shop, capital is that same number of months of the anchored month - fit-out, equipment, deposit
     and working capital for the shop that will actually trade. Where the labour-share shop is bigger,
     nothing moves. This is launch and purchase pricing only; a business already trading keeps the
     capital it was launched with. */
  if (bp && FOOTFALL_TRADES.has(String(bp.id))) {
    const capRow = Number(bp.baseCurrency === 'egy' && Number(bp.baseCapitalEgp) > 0 ? bp.baseCapitalEgp : bp.capitalUsd2026) || 0;
    const revRow = Number(bp.baseCurrency === 'egy' && Number(bp.baseRevEgp) > 0 ? bp.baseRevEgp : bp.monthlyRevUsd2026) || 0;
    const anchor = anchoredShopMonthlyDemand(launchCountry, S.year, bp.id, REFERENCE_ROTA_AREA);
    if (capRow > 0 && revRow > 0 && anchor > priced.revLocal) {
      const anchorCapital = Math.round(anchor * (capRow / revRow));
      if (anchorCapital > priced.capitalLocal) {
        priced.capitalLocal = anchorCapital;
        priced.capitalAnchorMonthly = anchor;
        priced.capitalAnchorMonths = capRow / revRow;
      }
    }
  }
  return priced;
}

/* Launch evaluation — ONE function, used by the launch code AND by the
   Ventures tab, so the tab never shows a launch button on a locked
   option that would auto-reject (the Verdant anti-pattern: Apply
   buttons on degree-locked jobs that then auto-reject).
   v2.17: reputation deleted — the old player-standing launch gate is
   gone from the business launch path; a venture is gated on age,
   licence and capital only. The player's own standing is untouched.
   ------------------------------------------------------------------ */
/* v560 - A LAUNCH IS PRICED WHERE THE BUSINESS WILL TRADE, NOT WHERE THE PLAYER SLEEPS. A business can be opened outside
   his country, so its launch wages and upfront staff cost come from that business's own country. */
export function launchCountryFor(S, bp, opts = null) {
  return opts?.country || bp?.country || S.country;
}

/* PRICING MEMO - ONE PRICE, ASKED MANY TIMES, ANSWERED ONCE.
   A launch card asks the same pricing question over and over: evaluateBusinessLaunch alone was called
   by the card, by every district quote (once per street, through launchUnitFor, plus once for the
   card's own payroll), by every dry-run press and by createBusiness itself, and each call built three
   preview shops and settled their months. Measured Egypt cafe 2026: one evaluate ~70-90 ms,
   launchDistrictQuote ~230-300 ms, one launch card ~5 s, the 64-row Start list ~12 s.
   The answer is a pure function of the state and the question: no clock, no Math.random and no
   localStorage anywhere on this path (the dice are S.rngState, inside the fingerprint). So the memo
   key is the whole state, serialised, plus every argument and every global flag that can change the
   price (preview depth, the crew-derivation guard, which settlement functions are registered).
   Anything that changes the price changes the key; a state that cannot be serialised exactly
   (functions, cycles) is never memoised. Results are cloned in and out, so a
   caller mutating its answer cannot poison the next reader. The cache is bounded by entries and by
   key bytes, oldest first out. */
export const launchCrewState = { busy: false };
/* Weak7-B: ONE FINGERPRINT PER RENDER, NOT ONE PER QUESTION. The memo
   key serialises the whole save - 82 KB on the married-owner fixture -
   and the Start list asks several hundred memoised questions against
   the same unchanging save in one render, so serialising it was over
   a second of the first render by itself. A screen does not write to
   the save it draws (v766), so a render may declare its state stable:
   the state is fingerprinted once, hashed to a token, and every
   memoised question inside the render keys on the token instead of
   re-serialising the save. The token is derived from the content, so
   a changed save is a different token on the next render and nothing
   stale can be served; a state that cannot be fingerprinted exactly
   (an open decision's callbacks) gets no token and prices as before.
   The hash is four seeded cyrb53 passes over the fingerprint plus its
   length: two different saves sharing a token is not a practical
   possibility, and the token never leaves the memo key. */
const _stablePricingTokens = new WeakMap();
let _stablePricingDepth = 0;
function pricingTokenFor(text) {
  let out = text.length.toString(36);
  for (const seed of [0, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35]) {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < text.length; i++) {
      const ch = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    out += ':' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }
  return '\u0000wl:stable:' + out;
}
/* Weak7-B: A COPY OF A STABLE SAVE IS THE SAME QUESTION EVERY PRESS.
   The dry run presses the launch on fresh copies of the save - same
   transform every time (businesses cleared, job cleared, cash set
   aside, quote mode marked) - and the memoised questions asked of a
   copy are all asked before the press writes anything to it: the
   evaluation and the unit resolution at the top of createBusiness,
   on a copy whose businesses list is still empty. Fingerprinting the
   whole copy for each of those questions re-serialised the save
   several times per row. A copy may therefore be declared derived
   from its stable parent under a label naming the transform, and
   keys on the parent's token plus that label for the length of the
   press. The declaration is the caller's assertion that the copy is
   that transform of that parent and that no memoised question will
   be asked of it after the press has written to it; the label must
   change if the transform does. */
export function withDerivedPricingState(parent, copy, label, fn) {
  const parentToken = parent && typeof parent === 'object' ? _stablePricingTokens.get(parent) : undefined;
  if (!parentToken || !copy || typeof copy !== 'object' || _stablePricingTokens.has(copy)) return fn();
  _stablePricingTokens.set(copy, parentToken + ':' + String(label));
  _stablePricingDepth++;
  try { return fn(); } finally { _stablePricingDepth--; _stablePricingTokens.delete(copy); }
}
export function isStablePricingState(state) {
  return !!state && typeof state === 'object' && _stablePricingTokens.has(state);
}
export function withStablePricingState(state, fn) {
  if (!state || typeof state !== 'object' || _stablePricingTokens.has(state)) return fn();
  /* ensured before the token is taken, so the shells pricing seeds
     are part of the fingerprinted state and the pricing entries
     inside the render can skip re-ensuring the same save per
     question - ensure sweeps the journal and the people every call,
     and the list asked it several hundred times a render. */
  ensureExtendedState(state);
  const text = pricingFingerprint(state);
  if (text === null) return fn();
  _stablePricingTokens.set(state, pricingTokenFor(text));
  _stablePricingDepth++;
  try { return fn(); } finally { _stablePricingDepth--; _stablePricingTokens.delete(state); }
}
function pricingFingerprint(parts) {
  let bad = false;
  try {
    const text = JSON.stringify(parts, (_k, v) => {
      if (_stablePricingDepth > 0 && v !== null && typeof v === 'object') {
        const token = _stablePricingTokens.get(v);
        if (token !== undefined) return token;
      }
      if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint') { bad = true; return undefined; }
      /* Weak7-B: a non-finite number is a value, not a reason to give
         up memoising. Every company row carries maxLevel Infinity, so
         the old rule silently un-memoised all twelve company rows -
         their evaluation, dry run and Start row re-priced on every
         render while the shops beside them were served from the memo.
         Non-finite numbers encode as a sentinel string, and a real
         string starting with the sentinel prefix is escaped by
         doubling it, so no string in a save can impersonate one. */
      if (typeof v === 'number' && !Number.isFinite(v)) return '\u0000wl:' + String(v);
      if (typeof v === 'string' && v.startsWith('\u0000wl:')) return '\u0000wl:' + v;
      return v;
    });
    return bad || typeof text !== 'string' ? null : text;
  } catch (_e) { return null; }
}
function clonePricingResult(value) {
  if (value === null || typeof value !== 'object') return value;
  try { return structuredClone(value); } catch (_e) { /* fall through */ }
  try { return JSON.parse(JSON.stringify(value)); } catch (_e) { return undefined; }
}
export function memoisedPricing(cache, parts, compute) {
  const key = pricingFingerprint([parts,
    launchPreviewState.depth === 0, launchCrewState.busy,
    typeof globalThis.__wlLaunchQuote === 'function',
    typeof globalThis.__wlMonthRunner === 'function',
    typeof globalThis.__wlBigClientQuote === 'function']);
  if (key === null) return compute();
  const hit = cache.get(key);
  if (hit !== undefined) {
    cache.delete(key); cache.set(key, hit);
    const copy = clonePricingResult(hit);
    return copy === undefined ? compute() : copy;
  }
  const result = compute();
  const stored = clonePricingResult(result);
  if (stored !== undefined) {
    cache.set(key, stored);
    cache._keyBytes = (cache._keyBytes || 0) + key.length;
    while (cache.size > 192 || cache._keyBytes > 6000000) {
      const oldest = cache.keys().next().value;
      if (oldest === undefined) break;
      cache._keyBytes -= oldest.length;
      cache.delete(oldest);
    }
  }
  return result;
}
const _evaluateLaunchCache = new Map();
export function evaluateBusinessLaunch(S, bp, mode = null) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  return memoisedPricing(_evaluateLaunchCache, [S, bp, mode], () => evaluateBusinessLaunchUncached(S, bp, mode));
}
/* Weak7-B: THE EVALUATION WITHOUT THE MONTH QUOTES. The full evaluation
   ends by building the shop twice on copies and settling its month in
   both run ways (plus the tech founder's two), because the launch CARD
   prints those months. Most callers never read them: the Start row
   reads the locks, the hours verdict and rev/capital; the press reads
   locks, capital, rev, the base cost, the licence fee and the manager
   wage range; the unit and district resolvers read rev/capital to size
   a roster. Every one of those fields is settled before the quotes run
   and none of them is overwritten by a quote except costLocal, whose
   pre-quote value the full evaluation already keeps as costBaseLocal
   for the press - so the light answer carries costBaseLocal = costLocal
   and is field-for-field the full answer on everything its callers
   read. It carries no monthQuote/firstMonth/pressManagerMonth and its
   expected-revenue and monthly-cost fields stay the stored-baseline
   estimates: a surface that prints a month must ask the full
   evaluation. Measured on the Egypt 2025 married-owner fixture, the
   quotes were ~3.2 s of the Start list's first render across 65 rows,
   for figures no row prints. */
const _evaluateLaunchLightCache = new Map();
export function evaluateBusinessLaunchLight(S, bp, mode = null) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  return memoisedPricing(_evaluateLaunchLightCache, [S, bp, mode], () => evaluateBusinessLaunchUncached(S, bp, mode, true));
}
function evaluateBusinessLaunchUncached(S, bp, mode = null, light = false) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  const launchCountry = launchCountryFor(S, bp);
  /* v766 - A PREVIEW DOES NOT MIGRATE: the Start screen calls this to price a launch, and it was normalising every business in the
     save while doing it. The launch's own record is normalised when it is created. */
  const locks = [];
  if ((S.player?.age ?? 0) < 19) locks.push('You must be 19 or older to register a company.');
  if (bp.reqMajor && !holdsDegree(S, bp.reqMajor)) {
    /* PLAIN WORDS AND THE RIGHT ARTICLE. "Licensing requires a ENGINEERING qualification" read as a shout and an article
       that does not agree with it. The line says what it takes, in the words a player uses. */
    const major = majorLabel(bp.reqMajor);
    locks.push(`Needs ${/^[aeiou]/i.test(major) ? 'an' : 'a'} ${major} degree.`);
  }
  /* v2.18 W4 — repriced per country (ventureWageScale above): the
     row's capital, takings and other costs scale with the country's
     real wage level, so the wage bill the launch seeds is covered the
     way it is in Egypt. Egypt's scale is exactly 1, so its numbers
     are unchanged. */
  const pricing = ventureRepriced(S, bp);
  const capitalLocal = pricing.capitalLocal;
  const revLocal = pricing.revLocal;
  /* Slice C quote=charge, triage fix: an enterprise quote is its fixed
     costs plus the rent of the real unit it will open in (launchUnitFor,
     the same unit createBusiness leases: the clinic's consulting room,
     the converged shop's household floor). Pricing a generic small unit
     instead shrank the premises and broke the sourced shop/clinic month. */
  const enterpriseRent = bp.id.startsWith('enterprise_')
    ? (Number(launchUnitFor(S, bp.id, null, S.city)?.monthlyRentLocal) || Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid/12,S.country,S.year)*(COMPANY_SECTORS[bp.id.slice(11)]?.rent?.[0]||0)))
    : 0;
  const costLocal = bp.id.startsWith('enterprise_')?Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid/12,S.country,S.year)*(COMPANY_SECTORS[bp.id.slice(11)]?.fixed||.1))+enterpriseRent:bp.id==='tech_founder'?Math.max(1,Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid/12,S.country,S.year)*.08)):pricing.costLocal;
  if ((S.money?.cash || 0) < capitalLocal) {
    locks.push(`Needs ${formatMoney(capitalLocal, S.country)} startup capital (you have ${formatMoney(S.money?.cash || 0, S.country)} in cash).`);
  }
  /* Batch20: a clinic or law firm needs the owner licensed to
     practise here and a premises licence for the place itself.
     The refusal names the missing licence and the next step; the
     premises fee is part of the bill the card quotes (the press
     charges it in createBusiness, so the dry run shows it). */
  const launchLicence = launchLicenceQuote(S, bp.id, launchCountry);
  if (launchLicence?.lock) locks.push(launchLicence.lock);
  if (launchLicence?.premisesFeeLocal > 0 && (S.money?.cash || 0) >= capitalLocal
      && (S.money?.cash || 0) < capitalLocal + launchLicence.premisesFeeLocal) {
    locks.push(`Needs ${formatMoney(launchLicence.premisesFeeLocal, S.country)} more for the ${launchLicence.premisesLabel.toLowerCase()} on top of the startup capital.`);
  }
  /* No number cap any more (v2.14 §1): the limit is management
     capacity — your free hours, or a manager's salary. The launch is
     never refused for hours alone here (a launch the player insists
     on self-running with no hours left goes unmanaged and decays —
     that is the enforcement, not a refusal); the screen states the
     real constraint in plain words and offers both paths. */
  const capacity = managementCapacityInfo(S);
  const ownerHoursFree = capacity.ownerHoursFree;
  /* v2.20 I3 — ONE wage source: the manager estimate is the shortlist
     curve at junior-mid skill (skill 45) for a business this size —
     the same curve the candidates ask on — and the screen shows the
     whole range the shortlist really asks, not a flat staff-role rate
     no candidate ever asks (the old 1.00 × mid estimate could never
     equal any ask, by construction). Measured Egypt 2022 fruit stall:
     estimate 6,394/mo, range 5,981–6,806/mo (was a flat 8,250). */
  const managerWageRangeLocal = managerWageRangeForVenture(S, revLocal, capitalLocal, S.country, bp.id);
  const managerWageEstimateLocal = managerWageForBusiness(S, { monthlyRev: revLocal, capitalInvested: capitalLocal, country: S.country, typeId: bp.id }, 45);
  const selfRunFullTimeOk = ownerHoursFree >= BUSINESS_FULL_TIME_HOURS;
  const selfRunPartTimeOk = ownerHoursFree >= BUSINESS_PART_TIME_HOURS;
  const needsManager = !selfRunPartTimeOk;
  const selfRunNote = selfRunFullTimeOk
    ? 'You run this yourself: 40h/week.'
    : selfRunPartTimeOk
      ? `You run this yourself: 18h/week part-time, a full-time business needs 40h/week, and you have ${ownerHoursFree}h/week free.`
      : '';
  const managerNote = `Needs a manager: managers for a business this size ask about ${aboutMoney(managerWageRangeLocal.low, S.country)}–${aboutMoney(managerWageRangeLocal.high, S.country)}/month (skill ${managerWageRangeLocal.lowSkill}–${managerWageRangeLocal.highSkill}).`;
  const constraintNote = needsManager
    ? `${managerNote} You have ${ownerHoursFree}h/week free, not enough to run it yourself, even part-time.`
    : `${selfRunNote} Or hire a manager instead: managers for a business this size ask about ${aboutMoney(managerWageRangeLocal.low, S.country)}–${aboutMoney(managerWageRangeLocal.high, S.country)}/month, and it costs none of your hours.`;
  /* When the caller knows the mode (the launch screen does), report
     the constraint for that mode specifically. */
  const modeHours = mode === 'full_time' ? BUSINESS_FULL_TIME_HOURS
    : mode === 'part_time' ? BUSINESS_PART_TIME_HOURS : null;
  const selfRunOkForMode = modeHours === null ? null : ownerHoursFree >= modeHours;
  /* v2.20 I3 — TRUE monthly cost, corrected model: the venture row's
     monthlyCost is OTHER costs only (supplies, utilities, marketing),
     NOT a lump containing wages — so the total is other + the starter
     wage bill (+ rent once it moves out of the house), never the lump
     alone. The old formula (lump + rent) left the whole wage bill out
     and made every venture look ~13,000/mo cheaper than it is.
     Expected settled takings (what the P&L really pays, after the
     part-time ×0.6 / home ×0.8 multipliers and a 0.9 wave allowance)
     are exposed for the viability warning, so the warning and the
     launch screen test the same numbers. */
  const midMonthly = eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year);
  const starterRoles = staffRolesForType(bp.id);
  /* v2.35: the estimate uses the same starter-team size the launch
     seeds (micro businesses seed two floor staff, not three). */
  /* v663 - THE CARD QUOTES THE ROTA THE PRESS ACTUALLY HIRES. The estimate used the 2 or 3 starter heads while the launch now
     hires the trade's reference rota for its floor, so the card under-quoted onboarding wages and the press charged more than
     the card said (egy retail: card 1,547,713 against a charge of 1,566,665). One owner for the headcount: referenceRotaFor at
     the neutral 45 m2 unit the quote is priced on, cycled through the trade's roles the same way the launch cycles them. */
  const launchHeadsEst = isCompanyLaunch(bp.id) ? 0 : referenceRotaFor(bp.id);
  const estRoles = Array.from({ length: launchHeadsEst }, (_, i) => starterRoles[i % Math.max(1, starterRoles.length)]);
  const wageEstimateLocal = Number(pricing.wageBillLocal) > 0 ? Number(pricing.wageBillLocal) : isCompanyLaunch(bp.id) ? 0 : starterRoles.length > 0
    ? estRoles.reduce((sum, role) => sum + roleWageLocal(S, role, launchCountry, { typeId: bp.id }), 0)
    : Math.round(midMonthly * 0.6) * launchHeadsEst;
  /* v638 - a tech founder's rent is the premises it launches into (techStartup.js techOfficePremises), not a share of a household rent; every other venture keeps this estimate until its own quote replaces it below. */
  const rentEstimateLocal = bp.id === 'tech_founder'
    ? techOfficePremises(S, { country: S.country, figuresCurrency: S.country }, 'home').monthlyRentLocal
    : Math.round(eraSalary(getCountry(S.country).monthlyBasket2026.rentStandard, S.country, S.year) * 0.8);
  const trueMonthlyCostLocal = costLocal + wageEstimateLocal + rentEstimateLocal;
  /* Calibration (GAME DESIGN, tuned not sourced): 5 seeds x 24 months of full monthly settlement show a manager-run part-time home venture books about 1.2x-1.8x (median 1.5x) of the old 0.9-allowance figure once reach and repeat custom build, while its costs match the estimate within a few percent. The expected takings carry that factor, taken as 1.3 so the warning leans cautious. */
  const expectedRevFullTimeHome = Math.round(revLocal * BUSINESS_HOME_REV_MULT * 0.9 * BUSINESS_SETTLED_REV_CALIBRATION);
  /* v8xx - THE QUOTE ASKS THE SAME QUESTION THE MONTH ASKS (v806). A part-time launch of a footfall trade opens the trade's
     roster, and a roster on the floor is not charged the owner's shorter week: the takings are not cut and the wages are paid
     as hired. Only a trade whose launch leaves the counter to the owner keeps the part-time multipliers. */
  const launchRotaServesCounter = FOOTFALL_TRADES.has(String(bp.id)) && launchHeadsEst > 0;
  const expectedRevPartTimeHome = Math.round(revLocal * (launchRotaServesCounter ? 1 : BUSINESS_PART_TIME_REV_MULT) * BUSINESS_HOME_REV_MULT * 0.9 * BUSINESS_SETTLED_REV_CALIBRATION);
  /* Part-time other costs run at BUSINESS_PART_TIME_COST_MULT (the P&L
     charges other ×0.75 part-time — some of it is fixed) — the warning
     tests the same numbers the P&L charges, not the full-time figure. */
  const monthlyCostPartTimeHomeSelf = Math.round(costLocal * BUSINESS_PART_TIME_COST_MULT) + Math.round(wageEstimateLocal * (launchRotaServesCounter ? 1 : BUSINESS_PART_TIME_HOURS / BUSINESS_FULL_TIME_HOURS));
  const monthlyCostPartTimeHomeManagerRun = Math.round(costLocal * BUSINESS_PART_TIME_COST_MULT) + wageEstimateLocal + managerWageEstimateLocal;
  const monthlyCostFullTimeHomeSelf = costLocal + wageEstimateLocal;
  /* Manager-run: the part-time cuts do not apply, so the estimate is the full-rate revenue against full-rate costs plus the manager. */
  const monthlyCostManagerRunHome = monthlyCostFullTimeHomeSelf + managerWageEstimateLocal;
  const result = {
    ok: locks.length === 0,
    locks,
    capitalLocal, revLocal, costLocal,
    premisesLicenceFeeLocal: launchLicence?.premisesFeeLocal || 0,
    premisesLicenceLabel: launchLicence?.premisesLabel || '',
    ventureScale: pricing.scale, /* v2.18 W4 — the per-country wage-level scale applied above (1 in Egypt) */
    wageEstimateLocal, rentEstimateLocal, trueMonthlyCostLocal,
    monthlyCostManagerRunHome,
    eraLabel: bp.to ? `Available ${bp.from}–${bp.to}` : `Available since ${bp.from}`,
    /* v2.14 §1 — management capacity (the real constraint, in plain
       words, for the launch screen). ok above is the hard locks only
       (age / licence / capital): a launch is possible
       through either path. selfRun* say whether YOUR hours cover it;
       needsManager says even part-time does not fit, so the honest
       screen shows the manager path. */
    ownerHoursUsed: capacity.ownerHoursUsed,
    ownerHoursFree,
    hoursNeededFullTime: BUSINESS_FULL_TIME_HOURS,
    hoursNeededPartTime: BUSINESS_PART_TIME_HOURS,
    hoursNeeded: modeHours,
    selfRunFullTimeOk,
    selfRunPartTimeOk,
    selfRunOk: selfRunPartTimeOk,
    selfRunOkForMode,
    needsManager,
    managerWageEstimateLocal,
    managerWageRangeLocal,
    expectedRevFullTimeHome,
    expectedRevPartTimeHome,
    /* v813 - THE ESTIMATES ARE KEPT BESIDE THE QUOTED FIGURES. The quote below overwrites the four fields above with the preview
       build's month, and the loss-risk warning must not read that preview (see ventureViabilityBaseHtml). These two pairs are the
       stored-baseline estimates as they were priced, and nothing else reads them. */
    estPartTimeSelf: { revenue: expectedRevPartTimeHome, costs: monthlyCostPartTimeHomeSelf },
    estFullTimeSelf: { revenue: expectedRevFullTimeHome, costs: monthlyCostFullTimeHomeSelf },
    monthlyCostPartTimeHomeSelf,
    monthlyCostPartTimeHomeManagerRun,
    monthlyCostFullTimeHomeSelf,
    selfRunNote,
    managerNote,
    constraintNote
  };
  /* v554 — THE CARD QUOTES THE MONTH THE BUSINESS WOULD SETTLE. Every home figure above is a multiplier of the venture's
     stored baseline; the month the player actually gets is a different calculation, and the two disagreed (a card quoting
     108,104 of sales for a month that settles at 13,663). When the settlement is available it replaces the estimate on the
     same fields, so the card and the first month come from one function. A staged company keeps its "no sales at launch"
     figures, because it truly earns nothing until a market is opened. */
  if (light) { result.costBaseLocal = costLocal; return result; }
  const staged = bp.id === 'tech_founder' || bp.id.startsWith('enterprise_');
  const quoteFn = launchQuoteFnFor();
  /* v554 — THE QUOTE DOES NOT DEPEND ON WHO IS ALLOWED TO SIGN FOR IT. This used to run only when the launch was
     allowed, so a card refused for age, hours or residence fell back to the stored multiplier estimate and printed
     94,331 of sales against 109,515 of costs for a business that settles at 10,664 against 6,948 the moment a family
     member registers it. The month is a property of the business, not of the refusal, so it is quoted either way. */
  if (!staged && quoteFn && launchPreviewState.depth === 0) {
    /* THE CARD QUOTES THE MONTH THE SHOP WILL RUN, IN EITHER MODE. The self quote was taken from a preview build while the
       manager quote already asked the press's own month (pressBuild), so on a non-footfall trade the two sides described two
       different shops: measured USA 2025, the part-time audience quoted 23,248 for a shop that settles 20,191 when he runs it
       himself and 27,308 under a manager - 15 per cent high in one mode and 15 per cent low in the other. Both sides now ask
       the month the press creates, so the quoted takings, the quoted costs and the warning are one shop per mode. */
    /* THE PRESS CANNOT BUILD A SHOP IT WOULD REFUSE, AND THE CARD MUST NOT FALL BACK TO AN ESTIMATE. A trade locked behind a degree
       (software studio: "Needs a Computer Science degree") makes the press month come back empty, and the card then printed the
       baseline estimate - 4,243 of costs on 19,856 of takings, a shop with no staff and no premises, which is not a month any shop
       has. v554 put this quote here so a refused card would NOT fall back to the stored multiplier, and the preview-build fallback
       that stood in its place was the same fault wearing a different coat; this change removed it and prints no month where no
       month can be built. */
    /* A LOCKED TRADE IS TWO THINGS, AND THE CARD MUST NOT BLUR THEM. A trade locked only by its startup capital is a trade
       whose month exists: the press builds it here with exactly the capital it needs set aside (cashAside), the month is quoted, and
       the lock is printed beside the figure by the card that already knows it. A trade the press refuses for a reason money cannot
       fix - a degree, the age, the residency - has no month at all, and the card now says that instead of printing a stored-baseline
       estimate dressed as one. v554 put this quote here so a refused card would not fall back to the stored multiplier, and the
       preview-build fallback that stood in its place was the same fault wearing a different coat: measured on the 64 rows at
       500,000 of cash, the roastery printed 152,856 of takings and 56,198 of costs from an estimate while the month it would settle
       is 70,518 against 56,198. Nothing is quoted when nothing can be built, and the reason is carried in monthQuote. */
    const qSelf = quoteFn(S, bp, { runBy: 'self', mode: 'part_time', months: 1, pressBuild: true, cashAside: true });
    const qMgr = quoteFn(S, bp, { runBy: 'manager', mode: FOOTFALL_TRADES.has(String(bp.id)) ? 'full_time' : 'part_time', months: 1, pressBuild: true, cashAside: true });
    if (qSelf && Number(qSelf.revenue) > 0) {
      /* the stored-baseline full-time scenario, kept before the quote overwrites the two fields it is built from */
      const ftEstBefore = { revenue: expectedRevFullTimeHome, costs: monthlyCostFullTimeHomeSelf, wages: Math.round(wageEstimateLocal), other: Math.round(costLocal) };
      result.firstMonth = { self: qSelf, manager: qMgr || null };
      result.expectedRevPartTimeHome = qSelf.revenue;
      result.expectedRevFullTimeHome = qSelf.revenue;
      result.monthlyCostPartTimeHomeSelf = qSelf.costs;
      result.monthlyCostFullTimeHomeSelf = qSelf.costs;
      /* v624 - a company launch keeps the zero the card was priced with; the quote hires the shopfront's opening roster
         and would otherwise put a wage bill on a card that shows none. */
      if (!isCompanyLaunch(bp.id) && !(Number(pricing.wageBillLocal) > 0)) result.wageEstimateLocal = qSelf.wages; /* labour-share trades keep the one payroll/takings pair */
      /* v555 — THE STORED COST STAYS THE BASE COST. This line puts the settled month's other costs into result.costLocal for
         the card, and createBusiness also stores costLocal as biz.monthlyCost. For a non-catalogue business the settlement
         then applies the part-time factor (x0.75) to that stored figure a second time, so the card quoted 383,654 a month
         and the month settled 287,741 (exactly 0.75 of it) for prop_brokerage, car_rental_fleet and exam_academy. The base
         is kept beside the quoted figure, and the new business is created from the base, so the factor is applied once. */
      result.costBaseLocal = costLocal;
      result.costLocal = Math.max(0, qSelf.costs - qSelf.wages);
      result.rentEstimateLocal = qSelf.rent;
      if (qMgr) { result.monthlyCostPartTimeHomeManagerRun = qMgr.costs; result.monthlyCostManagerRunHome = qMgr.costs; }
      /* v668 - the manager-run warning compares FULL-TIME takings with the manager-run cost, so a footfall shop quotes both from the one
         full-time manager-run month the press would settle, not from the part-time owner month. */
      /* v485 - ONE OWNER'S TAKINGS AGAINST THAT OWNER'S COSTS, for every venture, not only the footfall ones. v668 fixed this
         for the six footfall trades and left the rest pairing the part-time OWNER's takings with the MANAGER's costs, which
         reads as a loss the business does not make: the diagnostic lab's card said 649,300 of sales against 840,621 of
         manager costs, -29.5%, while the manager-run month it was describing settles 1,073,909 against the same 840,621, a
         profit of 21.7%. Ten of the eleven ventures were negative for that reason alone. The manager quote is already taken
         in the mode the trade runs a manager in (full time for a footfall shop, part time otherwise), so the same one-line
         pairing is right for both: when there is a manager month, the card quotes its takings beside its costs. The
         underlying margins are untouched; this only stops the card comparing two different owners. */
      if (qMgr && Number(qMgr.revenue) > 0) result.expectedRevFullTimeHome = qMgr.revenue;
      /* THE WARNING READ THE PRE-QUOTE ESTIMATE. estPartTimeSelf and estFullTimeSelf were written before the quotes existed and
         never refreshed, so the loss-risk line compared a manager-run cost against a takings figure no shop settles: measured
         USA 2025 logistics, assumed sales 111,534 against a shop that settles 163,845, a false 30,713 shortfall. Both scenarios
         now carry the press month for their own mode, so the warning and the card quote the same two figures. */
      /* A MANAGER MONTH WITH NO TAKINGS IS NOT A SCENARIO, AND THE CARD MUST NOT QUOTE ONE. The press month for a footfall
         trade run full time can come back with nothing sold - the shop has no custom yet at that build - and the guard above
         already refuses that month for the takings line. The same guard belongs here: measured USA 2025, restaurant and bakery
         both quoted "if sales match the assumed 0 USD/mo, costs run about 39,788 USD/mo higher", a sentence no shop reads as
         anything but broken. When the manager month has no takings the full-time scenario keeps the estimate it always had. */
      /* THE LINES THE CARD PRINTS COME OFF THE QUOTED MONTH, NOT OFF THE BASELINE. The card printed Wages and Other from
         wageEstimateLocal and costLocal * 0.75, and after the quote both of those are already the quoted part-time month's
         own figures - so the 0.75 was a second application of the part-time factor and the two lines came up short of the
         total beside them by a quarter of the other-cost line: measured USA 2025, cafe printed Wages 21,515 and Other 17,324
         against a total of 44,613, 5,774 missing, and 25 of the 64 rows did not add up. The scenario now carries the month's
         own wage and other lines so the sum closes by construction, and a scenario without a quoted month (the stored
         baseline, or a manager month with no takings) keeps the estimate lines the card has always printed. */
      const qLines = (q) => ({ revenue: Number(q.revenue) || 0, costs: Number(q.costs) || 0, wages: Math.round(Number(q.wages) || 0), other: Math.max(0, Math.round((Number(q.costs) || 0) - (Number(q.wages) || 0))), quoted: true });
      /* THE STEADY MONTH RIDES BESIDE EACH WAY'S FIRST MONTH, IN THE WAY THAT WAY RUNS. The card's steady row prints the
         headline way's projection (self-run when his week has room, a manager otherwise), and the manager-run shop's steady month
         is a different month of a different shop: measured on the cafe, egy 2025, the self-run steady month takes 178,106 against
         111,257 while the manager-run one takes 133,929 against 131,822. Carrying both here is what lets a caller compare like with
         like, and the manager one is forecastSteadyMonth's own figure to the pound (133,929 / 131,822 on that shop). */
      result.monthQuote = { state: 'quoted', steady: qSelf.steady || null, steadyManager: qMgr && qMgr.steady ? qMgr.steady : null };
      result.estPartTimeSelf = qLines(qSelf);
      result.estFullTimeSelf = (qMgr && Number(qMgr.revenue) > 0) ? qLines(qMgr) : ftEstBefore;
      /* v790 - THE LOSS-RISK WARNING ASKS THE MONTH THE PRESS CREATES, AND ASKS IT ONCE. The estimate above is a preview build
         (v668 built the footfall shops the way the press builds them and left every other trade on `preview: true`), and the two
         builds do not hire the same crew: measured on the tutoring centre (USA 2025, part-time, manager-run) the preview month
         carries 3 staff and 35,352 of costs while the month the press actually creates carries 6 staff and 15,943. So the warning
         compared a preview's cost against a preview's takings and called a shop that settles at +17,633 a loss. It now asks the
         press's own month for BOTH numbers, so it cannot be pulled apart by an estimate: the question is whether the month the
         press creates spends more than it takes, and it is answered on that month alone. The card's estimate is untouched. */
      try {
        const qPress = quoteFn(S, bp, { runBy: 'manager', mode: FOOTFALL_TRADES.has(String(bp.id)) ? 'full_time' : 'part_time', months: 1, pressBuild: true, cashAside: true });
        if (qPress) result.pressManagerMonth = { revenue: Number(qPress.revenue) || 0, costs: Number(qPress.costs) || 0, net: Number(qPress.net) || 0 };
      } catch (_) {
        /* v879 - NO ESTIMATE STANDS IN FOR A MONTH THAT COULD NOT BE BUILT. This left the loss line priced off the stored
           baseline when the press quote threw, which is the card printing an estimate as if it were the month. The flag below
           makes the loss lines say nothing at all rather than say something untrue. */
        result.pressQuoteFailed = true;
      }
    } else {
      /* NO MONTH, AND THE CARD SAYS WHY. The press refused this shop for a reason its capital cannot fix, so there is no month
         to print and no estimate that may stand in for one. The stored-baseline scenarios are cleared, which is what stops the
         loss-risk lines below speaking a month this shop has never had, and the reason is the engine's own lock sentence. */
      const locksNow = locks;
      result.monthQuote = { state: 'locked', reason: locksNow.length ? String(locksNow[0]) : 'This shop cannot be opened yet.' };
      result.estPartTimeSelf = null;
      result.estFullTimeSelf = null;
      result.pressManagerMonth = null;
    }
      /* v813 - THE OWNER-RUN PREVIEW IS NOT A MONTH, AND THE LOSS-RISK WARNING NO LONGER SPEAKS FROM IT. The warning's two
         owner-run lines compared the preview build's month with its own takings, which sounds safe and is not: on the dental clinic
         (USA 2025, part-time, owner-run) that preview charges 98,287 of costs against 90,190 of takings, while the month the press
         actually creates charges 75,369 against the same takings, and the trade settles +40,581 a year. The preview's other costs
         run about 30 per cent dear, an overstatement that was already there before v813 (74,668 against 57,655) and only crossed
         the takings line when this trade's cost rate was set to its band midpoint, so the card began calling a shop a loss on a
         month the press does not charge. The warning now asks the one month the press creates, with a manager (v790), and the
         owner-run lines are gone: they had no month to ask, only that preview. The card's own owner-run figures still come from the
         preview build, so the preview's 30 per cent overstatement is the next fault on this screen, and it is named here so nobody
         reads the quiet owner-run line as a claim that the preview is right. */
  }
  /* v640 - A TECH FOUNDER'S CARD QUOTES THE MONTH IT WILL SETTLE. A staged venture kept the household estimate path above, so the card said 546 a month where the month charged 785 (the cloud line was never on it). The costs now come from the same opening month the other ventures are quoted from, in the launch's own room, so the card and the first month are one figure. Revenue stays the staged zero. */
  if (bp.id === 'tech_founder' && quoteFn && launchPreviewState.depth === 0) {
    const qFull = quoteFn(S, bp, { runBy: 'self', mode: 'full_time', months: 1 });
    const qPart = quoteFn(S, bp, { runBy: 'self', mode: 'part_time', months: 1 });
    if (qFull && Number.isFinite(qFull.costs)) {
      result.rentEstimateLocal = qFull.rent;
      result.trueMonthlyCostLocal = qFull.costs;
      result.monthlyCostFullTimeHomeSelf = qFull.costs;
      result.monthlyCostPartTimeHomeSelf = qPart && Number.isFinite(qPart.costs) ? qPart.costs : qFull.costs;
    }
  }
  return result;
}

/* ------------------------------------------------------------------ *
   v2.18 W4 — launch-screen viability warning, rewritten v2.20 I3.
   The old version warned only when the starter wage bill exceeded the
   venture's FULL monthly takings — it never tested the manager's wage,
   never tested wages + other costs + rent against what the business
   actually settles, and used capacity revenue before the part-time
   ×0.6 / home ×0.8 / wave cuts, so it stayed silent for the fruit
   stall (13,613 wages vs 20,900 takings). The warning now tests the
   real comparison, on the settled numbers the launch evaluation
   already computes: (staff wages + other costs [+ manager wage when
   manager-run]) against the expected settled takings (part-time from
   home first — the employed player's path — then full-time). It names
   both numbers and the monthly shortfall the player covers from their
   salary. Returns '' when the takings cover the wage bill.
   ------------------------------------------------------------------ */
export function ventureViabilityWarningHtml(S, bp, ev = null) {
  return ventureConversionCapNoteHtml(S, bp) + ventureViabilityNotesHtml(S, bp, ev) + ventureLowCashNoteHtml(S, bp, ev);
}
/* v830 - A TRADE IN A FORMAT TOO SMALL FOR ITS OWN REFERENCE IS CAPPED BEFORE IT OPENS. The conversion a trade needs to book
   its filed month on a given street stops at the share a shopfront can serve (CONVERSION.max). Where the reference implies
   more, the shop will be capped every month of its life, and he should read that before he pays rather than discover it on
   the shop screen. An estimate of the format's street, not a promise: the district moves it. */
export function ventureConversionCapNoteHtml(S, bp) {
  if (!S || !bp || !FOOTFALL_TRADES.has(String(bp.id))) return '';
  const country = bp.country || S.country;
  const ref = Math.max(0, Number(anchoredShopMonthlyDemand(country, S.year, bp.id, REFERENCE_ROTA_AREA)) || 0);
  if (!(ref > 0)) return '';
  const cat = getVentureCatalog(bp.id);
  const items = cat && Array.isArray(cat.items) ? cat.items : [];
  const weight = items.reduce((a, x) => a + Math.max(0.01, Number(x.weight) || 1), 0);
  const avg = items.reduce((a, x) => a + (Number(x.price) || 0) * Math.max(0.01, Number(x.weight) || 1), 0) / Math.max(0.01, weight);
  if (!(avg > 0)) return '';
  const units = ref / avg;
  const { anchorFootfallDay } = anchoredDoor({ anchorMonthlyRevenue: ref, avgItemPrice: avg, country });
  const band = FOOTFALL_BAND.high_street.day;
  const share = band > 0 ? (CONVERSION.base * anchorFootfallDay) / band : CONVERSION.base;
  if (!(share > CONVERSION.max)) return '';
  return `<div class="bd-note">This trade needs more customers than a shop can serve: on a high street it needs ${Math.round(share * 100)} in every 100 passers-by, and no shopfront serves more than ${Math.round(CONVERSION.max * 100)}. It stays capped unless bought bigger.</div>`;
}
/* v2.21 GAME DESIGN: a business's loss is paid from the owner's own cash and savings, and a loss they cannot cover becomes a missed bill (three of them close it). So the launch screen compares what the owner would have left after the startup capital with three months of a bad month. A bad month is the game's own severe-month rule: sales at half of expected, costs as usual. Costs are the manager-run scenario's, the dearer of the two. The three-month buffer is mine, not sourced. */
export function ventureLowCashNoteHtml(S, bp, ev = null) {
  if (!S || !bp || bp.id.startsWith('enterprise_') || bp.id === 'tech_founder') return '';
  const e = ev || evaluateBusinessLaunch(S, bp);
  if (!e) return '';
  /* the buffer note prices a bad month off the quoted month, so it says nothing where no month is quoted */
  if (e.monthQuote && e.monthQuote.state === 'locked') return '';
  const cost = Math.max(Number(e.monthlyCostManagerRunHome) || 0, Number(e.monthlyCostFullTimeHomeSelf) || 0);
  const sales = Number(e.expectedRevFullTimeHome) || 0;
  const worst = cost - 0.5 * sales;
  if (!(worst > 0)) return '';
  /* Cash below the startup capital is already a locked launch with its own message, so no buffer note then. */
  if ((Number(S.money?.cash) || 0) < (Number(e.capitalLocal) || 0)) return '';
  const left = Math.max(0, (Number(S.money?.cash) || 0) - (Number(e.capitalLocal) || 0)) + Math.max(0, Number(S.money?.savings) || 0);
  if (left >= 3 * worst) return '';
  const fmt = (n) => formatMoney(Math.round(n), S.country);
  return `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">Low cash buffer</strong> · After ${fmt(e.capitalLocal || 0)} startup capital you would have about ${aboutMoney(left, S.country)} in cash and savings. A bad month (half the expected sales) costs about ${aboutMoney(worst, S.country)}, so that covers ${worst > 0 ? Math.floor(left / worst * 10) / 10 : 0} such months. An uncovered loss is a missed bill; three close the business.</div>`;
}
function ventureViabilityNotesHtml(S, bp, ev = null) {
  const base = ventureViabilityBaseHtml(S, bp, ev);
  if (!S || (bp && (bp.id.startsWith('enterprise_') || bp.id === 'tech_founder'))) return base;
  const e = ev || (bp ? evaluateBusinessLaunch(S, bp) : null);
  if (!e) return base;
  /* a shop with no month has nothing for the manager lines to ask, and the estimate they would fall back to is not a month */
  if (e.monthQuote && e.monthQuote.state === 'locked') return base;
  /* v879 - and the notes above refuse the same way: no loss line off an estimate where the press quote could not be taken. */
  if (e.pressQuoteFailed) return base;
  const mw = Number(e.managerWageEstimateLocal) || 0, eft = Number(e.expectedRevFullTimeHome) || 0;
  /* v790 - both numbers the manager lines compare come from the month the press creates, never from the estimate */
  const pmN = e.pressManagerMonth || null;
  /* v879 - WHERE THE PRESS QUOTE COULD NOT BE TAKEN, THE LOSS LINES ARE NOT PRICED AT ALL. The fallbacks below are the stored
     baseline, and a baseline is not the month the press creates: printing a gap from it told him a shop would lose money on a
     number nobody built. */
  if (e.pressQuoteFailed) return '';
  const pmRev = pmN && pmN.revenue > 0 ? pmN.revenue : eft;
  const pmCost = pmN && pmN.costs > 0 ? pmN.costs : (Number(e.monthlyCostManagerRunHome) || 0);
  const fmt = (n) => formatMoney(Math.round(n), S.country);
  /* v2.21 GAME DESIGN: when the manager's wage alone takes over a fifth of expected full-time sales, a slow stretch turns the business into a loss. The 20% threshold is mine, not sourced. */
  /* v668 - a manager-run month that is a loss is said once, by the loss line below; this line is only for a month that still earns. */
  const mrcFirst = pmCost;
  /* v2.21 GAME DESIGN: the manager-run scenario itself. When expected full-time sales leave under 10% after every cost with a manager (wages, other costs, the manager's wage), a slow month is a loss, so the launch screen says so plainly before the player commits. The 10% threshold is mine, not sourced. */
  const mrc = pmCost;
  /* v790 - ONE QUESTION, ASKED OF ONE MONTH: does the month the press creates spend more than it takes? Both figures come from
     that month and nowhere else, so the warning cannot be pulled apart by an estimate. The two threshold lines that used to sit
     here - the manager's wage over a fifth of sales, and a margin under ten per cent - are gone: both are judgements about a
     month that EARNS, and both fired on shops that settle at a comfortable profit (car_wash earns 14,514 a month with a manager
     and its wage share is 27 per cent; bookstore earns 418 and its margin is 0.9 per cent). A screen that tells him he will lose
     money on a shop that then earns is worse than no warning, and "thin" is not a loss. */
  if (pmCost > 0 && pmRev > 0 && pmCost > pmRev) return base + `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">Loses money if a manager runs it</strong> · With a manager, expected full-time sales of about ${aboutMoney(pmRev, S.country)}/mo leave a gap of about ${aboutMoney(pmCost - pmRev, S.country)} after about ${aboutMoney(pmCost, S.country)}/mo of costs. Run it yourself to cover the gap, or do not hand it to a manager.</div>`;
  /* v876 - THE CARD CARRIES TWO MONTHS, SO THE LOSS QUESTION IS ASKED OF BOTH. v790 asked only the first month the press
     settles, and on a footfall shop that month carries opening trade: measured on the cafe, Egypt 2025, the first month takes
     195,575 against 158,089 of costs while the steady month the same card prints takes 133,929 against 136,979. The card showed
     a steady row losing 3,050 a month and said nothing about it, because the only month the warning asked was the one that earns.
     A loss the card itself prints is a loss he must be told about, and the sentence names which month it is: the first month's
     trade is opening trade, it does not last, and the steady month is what the shop settles into. */
  const smM = e.monthQuote && e.monthQuote.steadyManager ? e.monthQuote.steadyManager : null;
  if (smM && Number(smM.revenue) > 0 && Number(smM.costs) > 0 && Number(smM.costs) > Number(smM.revenue)) {
    return base + `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">Loses money if a manager runs it</strong> · Month one takes ${fmt(pmRev)} against ${fmt(pmCost)} of costs, but opening trade does not last. Settled full-time sales of about ${aboutMoney(smM.revenue, S.country)}/mo leave a gap of about ${aboutMoney(smM.costs - smM.revenue, S.country)} after about ${aboutMoney(smM.costs, S.country)}/mo of costs. Run it yourself, or do not hand it to a manager.</div>`;
  }
  return base;
}
function ventureViabilityBaseHtml(S, bp, ev = null) {
  if (!S) return '';
  const e = ev || (bp ? evaluateBusinessLaunch(S, bp) : null);
  if (!e) return '';
  /* NO MONTH, AND THE CARD SAYS WHY. A shop the press refuses for a reason its capital cannot fix has no month to quote, and
     the two scenario lines below used to price one anyway from the stored baseline. The card prints the engine's own lock sentence
     and no figure, because a month on a shop that cannot open is a hypothetical dressed as a plan. */
  if (e.monthQuote && e.monthQuote.state === 'locked') {
    return `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">No month quoted</strong> · ${String(e.monthQuote.reason || 'This shop cannot be opened yet.')} There is no month to price until that is met, so this card shows none.</div>`;
  }
  const other = Number(e.costLocal) || 0;
  const fmt = (n) => formatMoney(Math.round(n), S.country);
  const wages = Number(e.wageEstimateLocal) || 0;
  const otherPT = Math.round(other * BUSINESS_PART_TIME_COST_MULT);
  const managerWage = Number(e.managerWageEstimateLocal) || 0;
  const expectedPT = Number(e.expectedRevPartTimeHome) || 0;
  const expectedFT = Number(e.expectedRevFullTimeHome) || 0;
  /* v790 - the manager lines in the base warning read the month the press creates, like the notes above */
  const pmN = e.pressManagerMonth || null;
  const pmRev = pmN && pmN.revenue > 0 ? pmN.revenue : expectedFT;
  const pmCost = pmN && pmN.costs > 0 ? pmN.costs : (Number(e.monthlyCostManagerRunHome) || 0);
  const selfPT = (Number(e.monthlyCostPartTimeHomeSelf) || 0);
  const mgrPT = (Number(e.monthlyCostPartTimeHomeManagerRun) || 0);
  if(bp&&bp.id.startsWith('enterprise_')){
    const mgrCost=Math.round(Number(e.monthlyCostPartTimeHomeManagerRun)||0),selfCost=Math.round(Number(e.monthlyCostPartTimeHomeSelf)||0);
    return `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">No sales at launch</strong> · Nothing is earned until you pick a market, finish setting up and open; some companies need premises first. Opening does not guarantee customers, and demand usually takes a year or two to build, so early losses are normal. Costs from launch, part-time: about ${aboutMoney(selfCost, S.country)}/mo run by you, about ${aboutMoney(mgrCost, S.country)}/mo with a paid manager. Estimates; real costs show after month one. Any gap comes from your cash or pay.</div>`;
  }
  if(bp&&bp.id==='tech_founder'){
    const mgrCost=Math.round(Number(e.monthlyCostPartTimeHomeManagerRun)||0),selfCost=Math.round(Number(e.monthlyCostPartTimeHomeSelf)||0);
    return `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">No sales at launch</strong> · Nothing is earned until you pick a product, finish the prototype and beta, and release it. Release does not guarantee paying users. Costs from launch, part-time: about ${aboutMoney(selfCost, S.country)}/mo run by you, about ${aboutMoney(mgrCost, S.country)}/mo with a paid manager; full-time costs more. Estimates; real costs show after month one. Any gap comes from your cash or pay.</div>`;
  }
  const warn=(mode,sc,manager=false)=>{
    const takings=Number(sc.revenue)||0, cost=Number(sc.costs)||0;
    const lw = sc.wages != null ? Number(sc.wages)||0 : wages;
    const lo = sc.other != null ? Number(sc.other)||0 : (mode==='Part-time'?otherPT:other);
    return `<div class="muted" style="margin:6px 0"><strong style="color:var(--brand-crimson)">Loss risk</strong> · ${mode}${manager?' + manager':''} · Scenario check: if sales match the assumed takings of about ${aboutMoney(takings, S.country)}/mo, costs run about ${aboutMoney(cost-takings, S.country)}/mo higher, and sales may come in higher or lower than this estimate. Profit unknown until month one settles. <span title="Assumption, not a prediction. Real money taken in varies and a loss reduces your cash." aria-label="Information">ⓘ</span><details><summary>Assumptions and costs</summary>Assumed sales about ${aboutMoney(takings, S.country)}/mo<br>Wages about ${aboutMoney(lw, S.country)}/mo · Other about ${aboutMoney(lo, S.country)}/mo${manager?` · Manager about ${aboutMoney(managerWage, S.country)}/mo`:''}</details></div>`;
  };
  /* v813 - THE OWNER-RUN LINES READ THE ESTIMATE, NOT THE PREVIEW BUILD'S MONTH. They used to read the quoted month, which sounds
     safer and is not: the preview build charges about a third more than the shop the press creates (dental clinic, USA 2025,
     owner-run part-time: 98,287 against 75,369 on the same takings, and the trade settles +40,581 a year), so once this trade's cost
     rate was set to its band midpoint the card began calling a profitable shop a loss. The preview is not the month the player
     gets, and no month the press creates can be built on this screen before premises are chosen, so the owner-run sentence is
     priced from the stored-baseline estimate, which is the same figure it printed before the quote existed. The preview's 30 per
     cent overstatement is the next fault on this screen, and it is named here so nobody reads these lines as a claim that the
     preview is right. */
  const estPT = e.estPartTimeSelf || { revenue: expectedPT, costs: selfPT };
  if (Number(estPT.costs) > Number(estPT.revenue)) return warn('Part-time', estPT);
  const estFT = e.estFullTimeSelf || { revenue: expectedFT, costs: selfFT };
  if (Number(estFT.costs) > Number(estFT.revenue)) return warn('Full-time', estFT);
  return '';
}

/* ------------------------------------------------------------------ *
   Business record: migrate old saves, keep the mirror in sync.
   Old single-business saves: the old monthlyCost lump already bundled
   wages inside it, so migration splits it — estimated wages move into
   staff entries and the same amount comes OFF monthlyCost, so the old
   business's total costs do not jump on load.
   ------------------------------------------------------------------ */
export function normalizeBusiness(S, biz) {
  if (!biz || typeof biz !== 'object') return null;
  /* Weak12-E: a bare old-save record with no name read "undefined
     moved" on its move card and "the sale of undefined" in the
     estate. It is an unnamed business until the player names it. */
  if (!biz.name) biz.name = biz.label || 'Unnamed business';
  if (typeof biz.level !== 'number') biz.level = 1;
  /* v2.20 I4 — ONE level cap: businessLevelCap(biz), one function of
     the premises (home = 2, rented or owned = no cap). maxLevel is a
     stored mirror of it, refreshed here after the premises are
     defaulted below — nothing gates on the stored field any more;
     displays and expandBusiness call the function, so a move out of
     the house lifts the cap at once. */
  if (typeof biz.maxLevel !== 'number') biz.maxLevel = Infinity;
  /* v2.17 W2 — growth state (same defaults as ensureGrowthState in
     businessGrowth.js, inlined here because that file imports this
     one and a cycle is not allowed): brand value, retained earnings
     (months of profit and loss, summed), everything ever put in,
     distress stage, market slump, death, group. */
  if (typeof biz.brandValue !== 'number' || Number.isNaN(biz.brandValue)) biz.brandValue = 1000;
  biz.brandValue = Math.max(0, Math.round(biz.brandValue));
  if (typeof biz.retainedEarnings !== 'number' || Number.isNaN(biz.retainedEarnings)) biz.retainedEarnings = 0;
  biz.retainedEarnings = Math.round(biz.retainedEarnings);
  if (typeof biz.totalCapitalIn !== 'number' || Number.isNaN(biz.totalCapitalIn)) {
    biz.totalCapitalIn = Math.max(0, Math.round(Number(biz.capitalInvested) || 0));
  }
  if (typeof biz.distressStage !== 'number') biz.distressStage = 0;
  if (typeof biz.marketSlumpMonths !== 'number') biz.marketSlumpMonths = 0;
  if (biz.dead === undefined) biz.dead = false;
  if (biz.deathCause === undefined) biz.deathCause = null;
  if (biz.group === undefined) biz.group = null;
  if (biz.brokeOut === undefined) biz.brokeOut = false;
  if (!biz.isBranch && biz.branchType === undefined) biz.branchType = null;
  if (biz.isBranch && !biz.branchType) biz.branchType = 'shop';
  if (typeof biz.volatility !== 'number') biz.volatility = 0.25;
  if (!biz.mode) biz.mode = 'full_time';
  /* v2.14 §1 — management state. biz.manager is the fixed contract
     (null, or { name, skill, wage, loyalty, policy, hiredYear,
     hiredMonth, personId }); Worker 2 owns the manager itself. The
     owner fields are the INTENT (Worker 2): ownerManaged false means
     nobody runs it (a manager left and the player never took it back).
     unmanagedMonths / atRisk are the decay state (businessCapacity.js
     owns the tick). Undefined ownerManaged means owner-run, as in
     v2.11 — a launched business is run by its owner until a manager
     is hired. */
  if (biz.manager === undefined) biz.manager = null;
  if (biz.ownerManaged === undefined) biz.ownerManaged = !biz.manager;
  if (typeof biz.ownerHoursPerWeek !== 'number') {
    biz.ownerHoursPerWeek = biz.ownerManaged
      ? (biz.mode === 'full_time' ? BUSINESS_FULL_TIME_HOURS : BUSINESS_PART_TIME_HOURS)
      : 0;
  }
  /* v557 - THE OWNER IS IN ONE PLACE. His Manchester, Edinburgh and Alexandria shops each counted 18 owner hours a week
     while he sat in Cairo: 54 hours a week of himself, in three countries. A business in another country gets none of
     his hours until he lives there; the flag lets the panel say so in one line. Recomputes every load, so it comes back
     by itself if he moves. */
  if (biz.ownerManaged) {
    const ownerHere = (biz.country || S.country || S.homeCountry) === (S.country || S.homeCountry || biz.country);
    biz.ownerAbroad = !ownerHere;
    biz.ownerHoursPerWeek = ownerHere
      ? (biz.mode === 'full_time' ? BUSINESS_FULL_TIME_HOURS : BUSINESS_PART_TIME_HOURS)
      : 0;
  } else {
    biz.ownerAbroad = false;
  }
  /* v557, Weak18-D window - A REQUEST LAPSES AFTER NINE MONTHS. His managers still carry asks from August 1995, August 1996 and February
     1996. A request is about the month it was made in; after the window it lapses with nothing paid and no loyalty lost. */
  if (Array.isArray(biz.managerAsks) && biz.managerAsks.length && Number.isFinite(Number(S.year))) {
    const nowIdx = monthIndex(S.year, S.month);
    const keep = [];
    let lapsed = 0;
    for (const a of biz.managerAsks) {
      const made = Number.isFinite(Number(a.createdMonthIndex))
        ? Number(a.createdMonthIndex)
        : (Number(a.createdYear) * 12 + (Number(a.createdMonth) || 1));
      if (Number.isFinite(made) && nowIdx - made >= REQUEST_WINDOW_MONTHS.manager) lapsed++; else keep.push(a); /* Weak18-D: same nine-month window as businessManager, one owner for the number */
    }
    if (lapsed) {
      biz.managerAsks = keep;
      recordJournalCapped(S, `manager_ask_lapsed_${biz.id}`, [`${lapsed} old ${lapsed === 1 ? 'request' : 'requests'} at ${biz.name} lapsed unanswered (${biz.manager?.name || 'the manager'} asked months ago and has moved on). Nothing was paid and no loyalty was lost.`], 'career', 2);
    }
  }
  if (typeof biz.unmanagedMonths !== 'number') biz.unmanagedMonths = 0;
  if (biz.atRisk === undefined) biz.atRisk = (biz.unmanagedMonths || 0) >= 3;
  if (!Array.isArray(biz.staff)) biz.staff = [];
  if (typeof biz.monthlyRev !== 'number') biz.monthlyRev = 0;
  if (typeof biz.monthlyCost !== 'number') biz.monthlyCost = 0;
  if (typeof biz.capitalInvested !== 'number') biz.capitalInvested = 0;
  /* v2.17: biz.repeatRate is the real state now — the share of
     customers who come back (0..1, 0.5 = neutral for a new business).
     The old deleted score is never set or read again; an old save may
     still carry its stale value in stored JSON, but nothing reads it. */
  if (typeof biz.repeatRate !== 'number' || Number.isNaN(biz.repeatRate)) biz.repeatRate = 0.5;
  biz.repeatRate = clamp(biz.repeatRate, 0, 1);
  if (!biz.premises) {
    /* v561 - NO BUSINESS STARTS AT HOME. A row with no address is unhoused until houseBusiness gives it a real unit on
       the next pass; it is never handed a house, a zero rent and a level cap of two. */
    biz.premises = { kind: 'unhoused', unitId: null, label: 'No place yet', monthlyRentLocal: 0, conditionPct: 90 };
  }
  /* v2.20 I4 — the stored cap follows the premises (see the note
     above): a home business caps at 2, a rented or owned unit has
     no cap. */
  biz.maxLevel = businessLevelCap(biz);
  if (typeof biz.premises.monthlyRentLocal !== 'number') biz.premises.monthlyRentLocal = 0;
  if (typeof biz.premises.conditionPct !== 'number') biz.premises.conditionPct = 90;
  if (biz.loanId === undefined) biz.loanId = null;
  if (typeof biz.misses !== 'number') biz.misses = 0;
  if (typeof biz.debtLocal !== 'number') biz.debtLocal = 0;
  if (typeof biz.monthsLosing !== 'number') biz.monthsLosing = 0;
  if (!biz.buffs) biz.buffs = { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 };
  if (biz.buffs.pricingDir === undefined) biz.buffs.pricingDir = 0;
  if (!biz.lastOpUsed) biz.lastOpUsed = { rd: -9999, bonus: -9999, pricing: -9999 };
  if (!Array.isArray(biz.history)) biz.history = [];
  if (biz.heirId === undefined) biz.heirId = null;
  if (biz.remote === undefined) biz.remote = false;
  if (!biz.foundedYear) biz.foundedYear = S.year;
  if (!biz.foundedMonth) biz.foundedMonth = S.month;
  if (!biz.country) biz.country = S.country;
  if (!biz.city) biz.city = S.city;
  if (!biz.pricingMode) biz.pricingMode = biz.buffs.pricingDir === 1 ? 'premium' : biz.buffs.pricingDir === -1 ? 'value' : 'balanced';
  /* Legacy `employees` count (v2.10 and earlier) -> real staff entries. */
  if (typeof biz.employees === 'number' && biz.employees > 0 && biz.staff.length === 0) {
    const wageEach = Math.max(100, Math.round(eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year) * 0.6));
    for (let i = 0; i < biz.employees; i++) {
      biz.staff.push({
        id: nextId(S, 'bstaff'), name: `Employee ${i + 1}`, role: 'Staff member',
        wageLocal: wageEach, morale: 65, skill: 50, hiredYear: biz.foundedYear, hiredMonth: biz.foundedMonth
      });
    }
    /* v2.20 I3 — the old lump bundled wages: move the estimated wage
       bill out of it ONLY when the lump actually contains it (see
       splitWagesFromCostLump in businessStaff.js). The old
       max(100, lump − wages) collapsed any lump smaller than its wage
       bill to 100. */
    biz.monthlyCost = splitWagesFromCostLump(biz.monthlyCost, wageEach * biz.employees, biz.monthlyRev);
  }
  biz.employees = biz.staff.length;
  if (!biz.lastPL) biz.lastPL = null;
  return biz;
}

/* v677 - A SHOP'S DOOR IS ITS TRADE, NOT THE WARD BEHIND IT. ONE-TIME, SILENT, IDEMPOTENT. A shopfront that settles from
   its catalogue and was built before the anchor moves onto the trade's turnover per head at the reference rota for its
   floor area, with the street term of its own city. It writes one flag and nothing else: no journal line, no repair line,
   nothing on screen, and a second run is a no-op because the flag is already set. The counter cap is untouched, so a shop
   with two people on the floor still hands over what two people can hand over. A v656 launch is skipped: it is already on
   the national anchor and is not moved by this migration. A home business is skipped: the anchor is a shopfront's street.
   Returns how many shops it converted, which is 0 on every load after the first. */
export function migrateShopDoorAnchor(S) {
  if (!S || !S.career || !Array.isArray(S.career.businesses)) return 0;
  let converted = 0;
  for (const biz of S.career.businesses) {
    if (!biz || biz.dead || biz.doorAnchoredV677 === true) continue;
    if (biz.demandAnchorV656 === true) continue;
    if (!FOOTFALL_TRADES.has(String(biz.typeId || ''))) continue;
    if (!settlesFromCatalog(biz.typeId)) continue;
    if (!biz.premises || String(biz.premises.kind || 'home') === 'home') continue;
    biz.doorAnchoredV677 = true;
    converted++;
  }
  return converted;
}

/* v486 - THE RESTATEMENT, APPLIED ONCE TO THE SHELF THAT IS ALREADY THERE (parent's ruling, 5 Dec 2026: the aged reading).
   v671 stopped a shop's spoiled stock from returning to the shelf, but only for shops launched after it: every shop on his
   save predates the flag and still gets the old return, so the units a month charges as spoilage go straight back on the
   shelf and stay there as an asset whose cost has already been paid. A shop that held 870 units through eight months of
   nobody selling them does not still have 870 good units.
   The rule, stated once: a shelf that has sat unsold for N months is aged at the shop's own spoilage rate for N months, and
   what that leaves is what can still be sold. Everything else on it is written off. It runs on every shop; a shop that sold
   something in its last settled month has not gone unsold and is only flagged. The rate is the one the month itself charges
   (shelfSpoilageRate: 15% a month on food and drink, nothing on anything else), so the migration and the settlement cannot
   disagree about what spoils. N is the run of settled months, newest first, that took nothing at all.
   It writes one stored shelf value through the same function the month reads, one writer (shelfSetUnits), one journal line
   in the shop's own money with the units, the months and the amount, and the flag a new launch carries, so from the next
   month the shop's own settlement keeps the gone stock off the shelf. Nothing is charged to the month: that cost was already
   in the spoilage line, so this only takes the units off the asset side, where they were counted twice. Versioned by the
   flag, so it runs once and a save already migrated cannot be migrated twice. A shop that never settled, has no shelf or
   has no spoilage rate is flagged and left alone. */
function unsoldMonths(biz) {
  const hist = Array.isArray(biz.history) ? biz.history : [];
  let months = 0;
  for (let i = hist.length - 1; i >= 0; i--) {
    const pl = hist[i] && (hist[i].pl || hist[i]);
    if (!pl) break;
    if ((Number(pl.revenue) || 0) > 0) break;
    months++;
  }
  if (!months && (Number(biz.monthsLosing) || 0) > 0 && (Number(biz.lastPL?.revenue) || 0) === 0) months = Number(biz.monthsLosing) || 0;
  return Math.min(60, months);
}
export function migrateShelfRestatementV486(S) {
  if (!S || !S.career || !Array.isArray(S.career.businesses)) return 0;
  let restated = 0;
  for (const biz of S.career.businesses) {
    if (!biz || typeof biz !== 'object' || biz.dead || biz.shelfV671 === true) continue;
    biz.shelfV671 = true;
    const shelf = biz.shelf && typeof biz.shelf === 'object' ? biz.shelf : null;
    if (!shelf || !Object.keys(shelf).length) continue;
    const rate = shelfSpoilageRate(biz.typeId);
    if (!(rate > 0)) continue;
    const months = unsoldMonths(biz);
    if (months < 1) continue;
    /* the shop's own spoilage rule, run once for every month the shelf sat unsold: what survives is what can still be sold */
    const keep = Math.pow(1 - rate, months);
    const next = {};
    let gone = 0;
    for (const [id, u] of Object.entries(shelf)) {
      const units = Math.max(0, Math.round(Number(u) || 0));
      const left = Math.floor(units * keep);
      gone += units - left;
      if (left > 0) next[id] = left;
    }
    if (!(gone > 0)) continue;
    const before = shelfValueLocal(S, biz);
    shelfSetUnits(S, biz, next);
    const after = shelfValueLocal(S, biz);
    /* one stored value: the shelf's own figure is written here, by the same function the month uses, so no reader has to
       work the value out again and nothing can disagree with the units beside it */
    biz.shelfValueLocal = after;
    const worth = before - after;
    if (!(worth > 0)) continue;
    biz.shelfNoteV660 = true;
    biz.shelfRestatedV486 = { units: gone, worth, months, month: (Number(S.year) || 0) * 12 + (Number(S.month) || 0) };
    recordJournal(S, `${biz.name}: the shelf has sat unsold for ${months} month${months === 1 ? '' : 's'}. ${gone.toLocaleString('en-US')} units of stock on it had gone off and could not be sold, and they are written off now, worth about ${aboutMoney(worth, biz.figuresCurrency || biz.country || S.country)}. The shelf holds only what can still be sold, and from this month the shop's orders have to cover what spoils.`, 'money');
    restated++;
  }
  return restated;
}

export function migrateBusinesses(S) {
  if (!S || !S.career) return S;
  if (!Array.isArray(S.career.businesses)) S.career.businesses = [];
  if (S.career.business && typeof S.career.business === 'object') {
    const old = S.career.business;
    if (!S.career.businesses.some(b => b && b.id === old.id)) {
      S.career.businesses.unshift(normalizeBusiness(S, old));
    }
  }
  S.career.businesses = S.career.businesses.map(b => normalizeBusiness(S, b)).filter(Boolean);
  /* A branch saved with a dash between its parent and its type takes the comma form the game writes today. */
  for (const b of S.career.businesses) {
    if (!b || !b.isBranch || typeof b.name !== 'string') continue;
    const fixed = branchNameCommaForm(b.name);
    if (fixed !== b.name) { b.name = fixed; S.businessRepairPending = true; }
  }
  /* v560 - every premises carries the floor it is paying for, including the ones saved before there was an area. */
  for (const b of S.career.businesses) ensurePremisesSize(b);
  repriceStaffWagesOnce(S);
  /* v677 - a shop's door is its trade, not a census ward: converted once, silently, and a no-op after that */
  migrateShopDoorAnchor(S);
  /* v486 - the v671 shelf restatement, applied once to the shelf already on the books */
  migrateShelfRestatementV486(S);
  /* v577 - A SHOP ABROAD KEEPS ITS OWN BOOKS. Once, on load: a business trading in a country other than the currency its books
     are kept in moves onto that country's money, at that year's rate; its rent is re-derived from its own city's rent table;
     its fixed other-cost line is priced at that country's scale; and its roster's wages are brought onto the current formula
     for its role and country. The month then runs in the book's currency and repatriation is where the rate bites. */
  for (const biz of S.career.businesses) {
    if (!biz || biz.dead) continue;
    const country = biz.country || S.country;
    if (country === (biz.figuresCurrency || S.country)) continue;
    alignBusinessBooksToCountry(S, biz);
    try {
      const unit = listCommercialPremises(S, biz.city, country, country, biz).find(u => u.unitId === biz.premises?.unitId);
      if (unit && biz.premises) { biz.premises.monthlyRentLocal = unit.monthlyRentLocal; biz.premises.valueNative = unit.valueNative; }
    } catch (_) { /* a city with no rent table keeps the converted rent */ }
    const bp = findVentureRow(S, biz.typeId);
    if (bp && !biz.catalog) { const q = ventureLocalPricingIn(S, bp, country); biz.monthlyCost = Math.max(otherCostsFloor(Math.round(Number(biz.monthlyRev) || 0)), q.costLocal); }
    for (const e of biz.staff || []) e.wageLocal = roleWageLocal(S, e.role, country, biz);
  }
  /* v560 - THE ROASTERY DOES NOT MOVE BY ITSELF. This block used to take every business found at home and move it onto the
     median street of its city at that street's rent. The rent was not taken from his cash, but it was invented: his
     roastery went from "Run from home" at 0 to a roasting room at 1,320 a month, dated 1997, and then the footfall was
     priced off an address he never agreed to. A save is not changed under the player, and no prompt is raised here either:
     the lease desk already offers a rented room with its rent and its sign-up cost beside the payroll, so the choice
     waits there until he goes looking for it. */
  /* v557 - A ROW WHOSE PARENT IS GONE STILL OPENS. Two of his businesses point at a parent that was deleted, so a tap on
     the row asked for a business that is not there and the app fell back to the list. The pointer is repaired on load:
     the branch keeps its own record and the dead parent id is kept beside it for the record. */
  const liveIds = new Set(S.career.businesses.map(b => b && b.id));
  for (const b of S.career.businesses) {
    if (b && b.parentBusinessId && !liveIds.has(b.parentBusinessId)) {
      /* v561 - A BRANCH WHOSE PARENT IS GONE GOES BACK TO THE BUSINESS IT BELONGS TO. A branch is named
         "<parent>, <type> <city>", so a live business of the same trade whose name is the branch's own prefix is its
         parent. Without this the branch kept a parent id that no longer exists, was dropped to "orphaned", and never
         appeared on the parent's Places tab: three branches, one reachable. Only when no such parent exists is it left
         orphaned. */
      /* a branch is named "<parent>, <type> <city>" and the older spelling used a dash: "Hawaa Specialty — Second shop
         Manchester". Both separators name the same parent. */
      const namedUnder = (parentName) => [',', ' — ', ' - '].some(sep => String(b.name || '').startsWith(String(parentName || '') + sep));
      const live = (S.career.businesses || []).filter(x => x && x.id !== b.id && !x.dead && !x.isBranch && x.typeId === b.typeId
        && namedUnder(x.name));
      const heir = live.sort((a, c) => (Number(c.capitalInvested) || 0) - (Number(a.capitalInvested) || 0))[0];
      if (heir) { b.parentBusinessId = heir.id; delete b.orphanedParentId; S.businessRepairPending = true; }
      else { b.orphanedParentId = b.parentBusinessId; b.parentBusinessId = null; }
      b.isBranch = true;
    }
  }
  /* v560 - A BUSINESS HAS AN ADDRESS. Home is not a premises: no shopfront, no rent, and a door that is a fraction of the
     street's. Every business found at home is moved once onto the smallest real unit its own trade can use, in its own
     city, at that unit's own rent, and the move is said out loud on the screen with the rent beside it. Nothing is
     invented: the unit and the rent are the lease desk's own numbers for that trade and that street. */
  /* v561 - ONE MANAGER, ONE RECORD. A manager is a person on the roster; the business also stores a manager record that
     no month rewrites, so the stored record kept a name and a wage from an old hire (Yasser Fawzy at 1,737) while the
     roster carried the man actually paid (Hassan Badawy at 940). The month pays the roster row, so the roster row is the
     record: the stored manager takes that person's name, wage, skill and id. */
  for (const b of S.career.businesses) {
    if (!b || b.dead || !b.manager) continue;
    const row = (b.staff || []).find(e => e && String(e.role || '') === 'manager');
    if (!row) continue;
    if (b.manager.name !== row.name || Number(b.manager.wage) !== (Number(row.wageLocal) || 0)) S.businessRepairPending = true;
    b.manager = { ...b.manager, id: row.id, name: row.name, wage: Number(row.wageLocal) || 0, skill: Number(row.skill) || b.manager.skill };
  }
  for (const b of S.career.businesses) { try { if (healSettledRepairMove(S, b)) S.businessRepairPending = true; } catch (e) {} }
  for (const b of S.career.businesses) { try { if (houseFromHome(S, b)) S.businessRepairPending = true; } catch (e) {} }
  /* v561 - A STORE IS NOT AN ADDRESS. Storage was offered to every trade, so a business could rent a shutter with no
     shopfront and a level cap of 0 and stand in it for good. Every business found trading from a store is moved once onto
     the smallest real unit its own trade can use, in its own city, at that unit's own rent, and the move is said out loud
     with the rent beside it, exactly as a business found at home is. */
  for (const b of S.career.businesses) { try { if (tradeOutOfStore(S, b)) S.businessRepairPending = true; } catch (e) {} }
  /* v562 - A TRADE THAT SELLS COFFEE DOES NOT STAND IN A ROASTING ROOM. A business in a family its trade may no longer rent
     is moved once onto the smallest real unit its trade can use, at that unit's rent, and the move says the rent out loud. */
  for (const b of S.career.businesses) { try { if (moveOutOfRetiredFamily(S, b)) S.businessRepairPending = true; } catch (e) {} }

  syncBusinessMirror(S);
  return S;
}

/* WHAT THE MOVE SAYS. One line, three facts: where the business traded, where it trades now, and the rent it pays
   there. The same sentence goes on the scene and in the journal, so a player who reloads before answering still has it. */
function moveText(biz, oldPlace, oldRent, unit, rent, book) {
  /* the old place is said in plain words, never read off a stored label: a label can carry an instruction or a phrase
     nobody wants to read back ("run from home") */
  const was = String(oldPlace || 'home');
  const at = Number(oldRent) > 0 ? ` at ${formatMoney(Number(oldRent), book)} a month` : '';
  const now = `${String(unit?.label || 'unit').toLowerCase()}${unit?.district ? ` in ${unit.district}` : ''}`;
  return `${biz.name} used to trade from ${was}${at}. It now trades from a ${now}. Rent is ${formatMoney(Number(rent) || 0, book)} a month.`;
}

/* v605 - A UNIT'S RENT STARTS IN THE MONTH THE MONTH CAN CHARGE IT.
   A repair move that landed in a month the shop had already settled (lastPL is this month) put the business in a unit whose
   rent that settled month never carried: the Places screen read "rent 3,195 a month" beside a month card with no rent line
   at all, and the shop looked like it was being charged a rent it never paid. The move is held for one month instead. The
   shop stays where the month it is showing traded from, and it takes the unit at the start of the next month, where the
   fold charges the rent. From then on the rent on the screen and the rent in the month are the same number. */
const MOVE_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function monthIndexOf(S) { return monthIndex(S.year, S.month, { defaultYear: 0, defaultMonth: 0 }); }
function monthLabelOf(idx) {
  const y = Math.floor((idx - 1) / 12);
  const m = ((idx - 1) % 12) + 1;
  return `${MOVE_MONTHS[m - 1] || ''} ${y}`.trim();
}
function settledThisMonth(S, biz) {
  const pl = biz && biz.lastPL;
  return !!(pl && Number(pl.year) === Number(S.year) && Number(pl.month) === Number(S.month));
}
function holdMoveUntilNextMonth(S, biz, next) {
  const fromIdx = monthIndexOf(S) + 1;
  biz.pendingPremises = { ...next, fromIdx };
  return fromIdx;
}
/* Put the business in the unit now when the current month has not settled yet (its fold will charge the rent), or hold it
   for the next month when it has, so no month is ever shown beside a rent it did not carry. */
function placePremises(S, biz, next) {
  /* v621 - A NEW PLACEMENT SUPERSEDES A HELD ONE. A held move sat in pendingPremises waiting for the next month, and a
     player who then placed a different unit immediately got the OLD unit applied on top of the new one when the month
     rolled: Places read the new shop, then the next month put the shop they had left back, at its old rent. The held move
     is dropped the moment a unit is actually placed. */
  if (settledThisMonth(S, biz)) { delete biz.pendingPremises; return holdMoveUntilNextMonth(S, biz, next); }
  placeBusinessInUnit(biz, next);
  return 0;
}
/* The held move takes effect on the first month that can charge for it. Called at the head of every month fold, before the
   rent is read, so the month that pays the rent is the month that shows the unit. */
export function applyPendingPremises(S, biz) {
  const p = biz && biz.pendingPremises;
  if (!p) return false;
  if (Number(p.fromIdx) > monthIndexOf(S)) return false;
  const { fromIdx, ...prem } = p;
  placeBusinessInUnit(biz, prem);
  const book = biz.figuresCurrency || biz.country || S.country;
  recordJournal(S, `${biz.name} moved into ${String(prem.label || 'its unit').toLowerCase()}${prem.district ? ` in ${prem.district}` : ''}, rent ${formatMoney(Number(prem.monthlyRentLocal) || 0, book)} a month, charged from this month.`, 'money');
  return true;
}
/* A business a repair already put in a unit during a month that had settled rent-free: put it back where that month traded
   from and let the unit start next month, so the screen and the settled month say the same thing. */
export function healSettledRepairMove(S, biz) {
  const p = biz && biz.premises;
  if (!p || !p.movedFromHome || !p.movedFrom) return false;
  /* v621 - THE HEAL DOES NOT TOUCH A UNIT THE PLAYER PLACED. v605's intent stands: a business must not trade from a unit
     it never paid for. But the trigger was "the settled month shows no rent", and a month that settled BEFORE the move
     charged no rent by definition, so it fired on every legitimate placement: it rewrote his save on load, dropped the
     shop back to a run from home, and ate a placement the player had just made on the very next turn. A unit placed
     through the move path is left alone; only a unit with no placement on record is healed. */
  if (p.placedVia === 'move') return false;
  if (Number(p.movedAt) !== monthIndexOf(S)) return false;
  if (!settledThisMonth(S, biz)) return false;
  if (Number(biz.lastPL && biz.lastPL.rent) > 0) return false;
  const next = { ...p };
  delete next.movedFrom;
  delete next.movedAt;
  delete next.movedFromHome;
  holdMoveUntilNextMonth(S, biz, next);
  biz.premises = { kind: 'home', label: 'Run from home', monthlyRentLocal: 0, conditionPct: 90 };
  biz.maxLevel = businessLevelCap(biz);
  /* v624 - THE JOURNAL SAYS WHAT THE RECORD SAYS. The move that put the unit on this business wrote "it now trades from a
     small shop, rent 3,195 a month" in a month that had already settled, and the heal then put the business back at home
     for that month: the Timeline kept a move the record no longer showed. The held lease is said out loud, with the month
     it starts and its rent, so the last word on the journal agrees with the premises record. */
  const book = biz.figuresCurrency || biz.country || S.country;
  recordJournal(S, `${biz.name} has not moved into its ${String(next.label || 'unit').toLowerCase()} yet. That lease starts in ${monthLabelOf(Number(biz.pendingPremises.fromIdx))} at ${formatMoney(Number(next.monthlyRentLocal) || 0, book)} a month, and until then it trades from home.`, 'money');
  return true;
}

/* WHAT A HELD MOVE SAYS. The unit is not paid for this month, so the sentence must not claim the business trades from it
   now: it names the month the rent starts, and the rent. */
function moveTextHeld(biz, unit, rent, book, fromIdx) {
  const now = `${String(unit?.label || 'unit').toLowerCase()}${unit?.district ? ` in ${unit.district}` : ''}`;
  return `${biz.name} moves into a ${now} in ${monthLabelOf(fromIdx)}. Rent is ${formatMoney(Number(rent) || 0, book)} a month, charged from that month.`;
}

/* THE TITLE IS THE SAME MOMENT AS THE BODY. A held move has not happened yet: its body says "moves into a small shop in
   July", so a title that says "moved" reads as a lie on the first card a new business ever shows (play-test). */
function moveTitle(biz, heldFrom) {
  return heldFrom ? `${biz.name} moves in ${monthLabelOf(heldFrom)}` : `${biz.name} moved`;
}

export function tradeOutOfStore(S, biz) {
  if (!S || !biz || biz.dead) return null;
  if (biz.pendingPremises) return null;
  const p = biz.premises;
  if (!p || String(p.kind || '') !== 'rented') return null;
  if (familyOfUnitId(p.unitId) !== 'storage') return null;
  const book = biz.figuresCurrency || biz.country || S.country;
  const city = biz.city || S.city, country = biz.country || S.country;
  let unit = null;
  try {
    const units = (listCommercialPremises(S, city, country, book, biz) || [])
      .filter(u => u && u.kind === 'rented' && familyOfUnitId(u.unitId) !== 'storage');
    unit = units[0] || null;
  } catch (e) { unit = null; }
  if (!unit) return null;
  const rent = Number(unit.monthlyRentLocal) || 0;
  const wasLabel = String(p.label || 'storage unit').toLowerCase();
  const wasRentStore = Number(p.monthlyRentLocal) || 0;
  const heldFrom = placePremises(S, biz, { kind: 'rented', unitId: unit.unitId, label: unit.label, district: unitStreet(unit), city,
    monthlyRentLocal: rent, conditionPct: Number(p.conditionPct) || 90, movedFromStore: true, movedAt: monthIndexOf(S), placedVia: 'move',
    movedFrom: { label: wasLabel, rent: wasRentStore } });
  const storeText = heldFrom ? moveTextHeld(biz, unit, rent, book, heldFrom) : moveText(biz, 'a storage unit', wasRentStore, unit, rent, book);
  queueScene(S, {
    key: `biz_store_moved_${biz.id}`,
    category: 'business',
    title: moveTitle(biz, heldFrom),
    text: storeText,
    choices: [{ label: 'Right', dismiss: true }]
  });
  return unit;
}

export function moveOutOfRetiredFamily(S, biz) {
  if (!S || !biz || biz.dead) return null;
  if (biz.pendingPremises) return null;
  const p = biz.premises;
  if (!p || String(p.kind || '') !== 'rented' || !p.unitId) return null;
  const family = familyOfUnitId(p.unitId);
  if (!family) return null;
  /* v730 - THE SAME QUESTION, ASKED THE SAME WAY. v754 made a trade's floor go with the model: the household-goods floor
     is only offered where the country's own items-per-square-metre rate is sourced, and a country still on the Egyptian
     anchor keeps the shop family. listCommercialPremises asks unitFamiliesFor with the business's country and niche, and
     this guard asked it with neither, so in India a shop opened on comm_shop was judged to be standing in a family its
     trade may no longer rent, and was moved - to the same unit, at the same rent, with a Timeline card saying it had
     moved from somewhere it had never been. */
  if (unitFamiliesFor(biz.typeId, biz.country || S.country, biz.enterprise ? biz.enterprise.niche : undefined).some(f => f.id === family)) return null;
  const wasLabel = String(p.label || 'unit').toLowerCase();
  const wasRent = Number(p.monthlyRentLocal) || 0;
  const before = { ...p };
  const unit = houseBusiness(S, biz);
  if (!unit) return null;
  /* v730 - A MOVE TO WHERE IT ALREADY STANDS IS NOT A MOVE. The repair pass houses a business in the first unit its trade may
     rent, and that is often the unit it is standing in: the placement is a no-op, and announcing it would tell the player a
     shop had moved from itself. */
  if (String(unit.unitId || '') === String(p.unitId || '') && Number(biz.premises?.monthlyRentLocal || 0) === Number(p.monthlyRentLocal || 0)) {
    biz.premises = before;
    biz.maxLevel = businessLevelCap(biz);
    return null;
  }
  const book = biz.figuresCurrency || biz.country || S.country;
  const rent = Number(biz.premises?.monthlyRentLocal) || 0;
  biz.premises.movedFrom = { label: wasLabel, rent: wasRent };
  let heldFrom = 0;
  if (settledThisMonth(S, biz)) {
    const next = { ...biz.premises };
    biz.premises = before;
    biz.maxLevel = businessLevelCap(biz);
    heldFrom = holdMoveUntilNextMonth(S, biz, next);
  }
  const oldPlace = family === 'storage' ? 'a storage unit' : family === 'roasting' ? 'a roasting unit' : 'a unit';
  const text = heldFrom ? moveTextHeld(biz, unit, rent, book, heldFrom) : moveText(biz, oldPlace, wasRent, unit, rent, book);
  recordJournal(S, text, 'money');
  queueScene(S, {
    key: `biz_family_moved_${biz.id}`,
    category: 'business',
    title: moveTitle(biz, heldFrom),
    text,
    choices: [{ label: 'Right', dismiss: true }]
  });
  return unit;
}

export function houseFromHome(S, biz) {
  if (!S || !biz || biz.dead) return null;
  if (biz.pendingPremises) return null;
  /* v222 - A TRADE THAT MAY TRADE FROM HOME IS LEFT WHERE IT IS. This pass houses every business it finds with no address,
     and it did not ask the home list, so a founder who launched in the Home studio was moved into a rented room at the first
     settlement and paid rent from then on. The home list is the rule; it is read here. */
  if (homeAllowedForType(biz.typeId)) return null;
  const p = biz.premises;
  /* only a business with no address of its own is housed: a rented or owned unit is already its own, whatever the unit id */
  if (p && String(p.kind || '') !== 'home' && p.unitId !== null && p.unitId !== undefined) return null;
  if (p && ['rented', 'owned'].includes(String(p.kind || ''))) return null;
  const book = biz.figuresCurrency || biz.country || S.country;
  const city = biz.city || S.city, country = biz.country || S.country;
  let unit = null;
  try {
    /* the lease desk's own ladder for this trade: the first unit it offers is the smallest one that trade can use */
    const units = (listCommercialPremises(S, city, country, book, biz) || []).filter(u => u && u.kind === 'rented');
    unit = units[0] || null;
  } catch (e) { unit = null; }
  if (!unit) return null;
  const rent = Number(unit.monthlyRentLocal) || 0;
  const wasLabel = String(p?.label || 'home').toLowerCase();
  const wasRent = Number(p?.monthlyRentLocal) || 0;
  const heldFrom = placePremises(S, biz, { kind: 'rented', unitId: unit.unitId, label: unit.label, district: unitStreet(unit), city,
    monthlyRentLocal: rent, conditionPct: 90, movedFromHome: true, movedAt: monthIndexOf(S), placedVia: 'move',
    movedFrom: { label: wasLabel, rent: wasRent } });
  const text = heldFrom ? moveTextHeld(biz, unit, rent, book, heldFrom) : moveText(biz, 'home', wasRent, unit, rent, book);
  recordJournal(S, text, 'money');
  queueScene(S, {
    key: `biz_moved_${biz.id}`,
    category: 'business',
    title: moveTitle(biz, heldFrom),
    text,
    choices: [{ label: 'Right', dismiss: true }]
  });
  return unit;
}

/* A MOVE THAT IS STILL WAITING FOR AN ANSWER AFTER A RELOAD STILL SAYS EVERYTHING. The scene is rebuilt from the
   premises record the move wrote: where it traded, where it trades now, and the rent. */
export function restoreBusinessMoveScene(S, saved) {
  const m = /^biz_(family_|store_)?moved_(.+)$/.exec(String(saved?.key || ''));
  if (!m) return null;
  const biz = (S?.career?.businesses || []).find(b => b && b.id === m[2]);
  const p = biz?.premises;
  if (!p) return null;
  const book = biz.figuresCurrency || biz.country || S.country;
  /* A HELD MOVE REBUILDS AS A FUTURE MOVE, NOT AS THE PREMISES RECORD: the business still trades from where the month
     traded, so reading the record back produced "Hawaa Specialty moved / trades from a run from home. Rent is 0 EGP" -
     title, body and journal each telling a different moment on the first card of the game (play-test). */
  if (biz.pendingPremises) {
    const held = biz.pendingPremises;
    const fromIdx = Number(held.fromIdx) || 0;
    const text = moveTextHeld(biz, held, Number(held.monthlyRentLocal) || 0, book, fromIdx);
    return { ...saved, title: moveTitle(biz, fromIdx), text, choices: saved.choices?.length ? saved.choices : [{ label: 'Right', dismiss: true }] };
  }
  const rent = Number(p.monthlyRentLocal) || 0;
  const unit = { label: p.label, district: p.district };
  const atHome = String(p.kind || '') === 'home';
  const text = p.movedFrom
    ? moveText(biz, /home/.test(String(p.movedFrom.label || '')) ? 'home' : p.movedFrom.family === 'storage' ? 'a storage unit' : p.movedFrom.family === 'roasting' ? 'a roasting unit' : 'a unit', p.movedFrom.rent, unit, rent, book)
    : atHome
      ? `${biz.name} trades from home and pays no rent.`
      : `${biz.name} trades from a ${String(p.label || 'unit').toLowerCase()}${p.district ? ` in ${p.district}` : ''}. Rent is ${formatMoney(rent, book)} a month.`;
  return { ...saved, title: p.movedFrom ? `${biz.name} moved` : atHome ? `${biz.name} trades from home` : `${biz.name} moved`, text, choices: saved.choices?.length ? saved.choices : [{ label: 'Right', dismiss: true }] };
}

export function syncBusinessMirror(S) {
  if (!S || !S.career) return;
  if (!Array.isArray(S.career.businesses)) S.career.businesses = [];
  S.career.business = S.career.businesses[0] || null;
  return S.career.business;
}

export function resolveBusiness(S, bizRef) {
  /* v766 - A LOOKUP DOES NOT MIGRATE. resolveBusiness is called by every screen that names a business, and migrating here wrote to
     the save as the screen drew. Load migrates (gameLoop) and creation normalises (normalizeBusiness); a reader reads what is stored. */
  if (!bizRef) return S.career.business || null;
  if (typeof bizRef === 'object') return bizRef;
  const direct = (S.career.businesses || []).find(b => b.id === bizRef);
  if (direct) return direct;
  /* v557 - an id that names a business which is gone resolves to the row that was its branch, so a click on that row
     opens something real instead of dropping back to the list. */
  const orphan = (S.career.businesses || []).find(b => b && b.parentBusinessId === bizRef);
  if (orphan) { orphan.orphanedParentId = bizRef; orphan.parentBusinessId = null; return orphan; }
  return null;
}

/* Workload: a full-time business takes ~40 hrs/week, part-time 18.
   Total = job hours + ALLOCATED business hours. Over 50 -> "Stretched".
   ------------------------------------------------------------------ */
export function computeWorkload(S) {
  /* v766 - A LOOKUP DOES NOT MIGRATE (see resolveBusiness): the header and the cards read stored hours. */
  /* v2.20 I4 — ONE hour computation. The workload is the ALLOCATED
     hours from the single allocation walk in businessCapacity.js
     (managementCapacityInfo), not the intended hours: a business whose
     hours do not fit in the week costs 0 here, and the hours it needs
     but did not get are reported as uncovered, never folded into the
     total. So the header, the Stretched penalty and the card all read
     the same number: job 48 + allocated 18 = 66, free 70 − 66 = 4. */
  const cap = managementCapacityInfo(S);
  const jobHours = cap.jobHours;
  const businessHours = cap.ownerHoursUsed;
  const totalHours = cap.workloadHours;
  let ownerRunCount = 0;
  for (const biz of (S.career.businesses || [])) {
    if (biz.manager) continue;
    if (biz.ownerManaged === false) continue;
    ownerRunCount += 1;
  }
  return {
    jobHours, businessHours, secondJobHours: cap.secondJobHours || 0, studyHours: cap.studyHours || 0, totalHours,
    stretched: totalHours > BUSINESS_STRETCHED_HOURS,
    partTimeWithJob: jobHours > 0 && (S.career.businesses || []).some(b => !b.manager && b.ownerManaged !== false && b.mode === 'part_time'),
    ownerRunCount,
    /* Managed counts use the ONE definition (businessIsManaged:
       a manager, or the owner with allocated hours >= mode hours) —
       the same count the header prints and the card badges show. */
    managedCount: cap.managedCount,
    unmanagedCount: cap.unmanagedCount,
    ownerHoursFree: cap.ownerHoursFree,
    uncoveredHours: cap.uncoveredHours,
    uncoveredNames: cap.uncoveredNames
  };
}

/* Monthly workload consequences — called from the settlement, once a
   month. Stretched: +5 stress/month, job performance −2/month. A
   part-time business alongside a job also costs −2 performance/month
   (split attention), even under 50 hours. Said plainly in the journal
   the first month it bites, not spammed every month. */
/* v486 - NOBODY RUNS THIS SHOP, SAID OUT LOUD AND NOTHING MORE. The decay that used to punish an unmanaged business was cut
   (applyUnmanagedDecay is a no-op and unmanagedMonths stays where it is), and the warning went with it, so a shop with no
   manager, none of his hours and no staff on the floor ran month after month taking nothing and saying nothing: his Edinburgh
   shop bled for six months in silence. The warning is restored on its own, once per shop, when all three are empty. Nothing is
   charged, no counter moves, no revenue changes: it writes one journal line and sets one flag. The flag clears the month
   somebody is actually in the shop, so it warns again if the shop empties out a second time. */
function warnNobodyRunsTheShop(S) {
  const list = Array.isArray(S?.career?.businesses) ? S.career.businesses : [];
  for (const biz of list) {
    if (!biz || typeof biz !== 'object' || biz.dead || biz.siteOnly) continue;
    const staff = Array.isArray(biz.staff) ? biz.staff.filter(Boolean) : [];
    /* nobody runs it: no manager, no staff, and the owner's hours do not reach it (he is not in that country, or he never
       took it back after a manager left). businessIsManaged is the one owner of that question. */
    const nobody = !biz.manager && staff.length === 0 && !businessIsManaged(S, biz);
    if (!nobody) { if (biz.nobodyWarnedV486) biz.nobodyWarnedV486 = false; continue; }
    if (biz.nobodyWarnedV486 === true) continue;
    biz.nobodyWarnedV486 = true;
    recordJournal(S, `Nobody is running ${biz.name}. It has no manager, you give it none of your hours and it has no staff, so it sells nothing while its rent and its bills keep coming. Hire someone for it, give it your hours, or close it.`, 'money');
  }
}

export function applyWorkloadMonth(S) {
  const w = computeWorkload(S);
  /* v2.14 §1 — unmanaged decay ticks once a month, here, AFTER the
     settlement's P&L loop (this function is called there, once a
     month). The P&L of month N uses the unmanaged state of month N-1;
     this tick then advances it, so revenue and morale slide month over
     month and the at-risk flag lands at 3 months. It runs even when
     the player is not Stretched — the early return below must not
     skip it. */
  tickBusinessCapacityMonth(S);
  try { warnNobodyRunsTheShop(S); } catch (e) {}
  if (!w.stretched && !w.partTimeWithJob) {
    S.career._stretchedNoted = false;
    return w;
  }
  if (w.stretched) {
    S.player.vitals.stress = clamp((S.player.vitals.stress || 0) + 5);
    if (!S.career._stretchedNoted) {
      S.career._stretchedNoted = true;
      /* Weak18-E: a long job alone is stretched too, and the line must
         not invent businesses the player does not run. */
      const load = w.studyHours > 0 && w.jobHours > 0
        ? 'across your job and your part-time study'
        : w.secondJobHours > 0 && w.businessHours > 0
        ? 'across your job, your second job and the businesses you run yourself'
        : w.secondJobHours > 0 ? 'across your job and your second job'
        : w.businessHours > 0 && w.jobHours > 0
        ? 'across your job and the businesses you run yourself'
        : w.businessHours > 0 ? 'running your businesses yourself' : 'at your job';
      recordJournal(S, `You are stretched thin: ${w.totalHours} hours a week ${load}, over the 50-hour line. Stress rises each month until the load drops.`, 'work');
    }
  }
  if (S.career.employed && S.career.job && (w.stretched || w.partTimeWithJob)) {
    const job = S.career.job;
    job.performance = clamp((job.performance ?? 65) - 2, 0, 100);
    if (job.performanceParts) {
      job.performanceParts.quality = clamp((job.performanceParts.quality ?? 65) - 2, 0, 100);
      job.performanceParts.managerView = clamp((job.performanceParts.managerView ?? 65) - 2, 0, 100);
    }
  }
  return w;
}

/* ------------------------------------------------------------------ *
   Launch / expand / sell / close.
   ------------------------------------------------------------------ */
/* v2.47 — one legal-status rule for ALL earning. The salary gate
   (canLegallyEarnSalary) already withholds pay and freezes trading for an
   undocumented player; registration itself was still open, which let a
   deported player found a company the same month. Now the registry refuses
   the filing, and the one real-world workaround is a designed mechanic:
   an adult family member who IS a citizen here can front the registration
   in their own name (they hold 51% — it is legally theirs) until the
   player's status is fixed, then regulariseBusinessOwnership moves it back.
   DESIGN CALL (disclosed): the transfer back is free and instant — family
   fronting is modelled as trust, not a legal battle. */
export function eligibleFronters(S) {
  const out = [];
  for (const p of Object.values(S.people || {})) {
    if (!p || !p.alive) continue;
    if (!['spouse', 'parent', 'sibling', 'child'].includes(p.role)) continue;
    const age = S.year - (p.birthYear ?? (S.year - 30));
    if (age < 18) continue;
    if (!(p.citizenships || []).includes(S.country)) continue;
    out.push({ id: p.id, name: p.fullName || p.firstName || 'Family member', role: p.role });
  }
  return out;
}

/* v554 — the launch card asks what the month would settle to by building a throwaway business on a copy of the state.
   This flag stops that preview from asking for a preview of its own. */
export const launchPreviewState = { depth: 0 };
/* v554 — the launch card must quote the month the business would settle, and only the settlement can say what that is. The
   settlement registers itself here, so this module never imports it back. */
export function registerLaunchQuote(fn) { globalThis.__wlLaunchQuote = typeof fn === 'function' ? fn : null; }
/* v836 - THE LAUNCH ASKS THE SETTLEMENT FOR A MONTH, WITHOUT IMPORTING IT BACK. The first stock is sized from the trade the
   shop can serve, and that is a figure only the month's own chain knows: the door and the service capacity. businessMonthly
   already imports this module, so the settlement registers its month runner here the same way it registers its launch quote,
   and this module calls it when a launch needs to know what the shop it just built could serve. */
export function registerMonthRunner(fn) { globalThis.__wlMonthRunner = typeof fn === 'function' ? fn : null; }
function monthRunnerFor() { return typeof globalThis.__wlMonthRunner === 'function' ? globalThis.__wlMonthRunner : null; }
function launchQuoteFnFor() { return typeof globalThis.__wlLaunchQuote === 'function' ? globalThis.__wlLaunchQuote : null; }
/* A BUSINESS HE NAMED IS HIS TO RENAME. createBusiness builds the name from the surname ("Hawaa Tech"), and until now
   nothing wrote biz.name again: the portfolio, the branch list, the journal and every screen that reads the name kept the
   launch's words. This writes the name and nothing else. The player's papers are untouched, which is the one thing
   correctFamilyName owns: a surname correction still moves the names the game generated from the old surname, and a name
   he set himself is not one of those. */
export function renameBusiness(S, biz, name) {
  if (!biz || biz.dead) return { ok: false, msg: 'That business is not open.' };
  const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 48);
  if (!clean) return { ok: false, msg: 'Give the business a name.' };
  if (clean === biz.name) return { ok: false, msg: `It is already called ${clean}.` };
  const old = biz.name;
  biz.name = clean;
  recordJournal(S, `${old} is now called ${clean}.`, 'business');
  return { ok: true, msg: `Renamed to ${clean}.` };
}

/* v624 - A SMALL COMPANY IS SMALL. The opening roster used to be every role the type lists, so a clinic opened with five on
   the payroll (doctor, nurse, receptionist, cleaner, security) against a first premises' takings, and lost money in every
   country from its first month. A company type with a core role now opens with that role alone and hires up as it grows, the
   same shape as a builder's yard opening with one crew. */
function openingRoster(typeId){
  const roles = [...new Set(staffRolesForType(typeId) || [])].filter(r => r && r !== 'manager');
  const sector = String(typeId || '').startsWith('enterprise_') ? String(typeId).slice(11) : '';
  const core = sector ? COMPANY_SECTORS[sector]?.core : null;
  return core && roles.includes(core) ? [core] : roles;
}
/* v682/v687 - THE TRADE'S REFERENCE FLOOR: the smallest legal unit it can stand in, which is the size its row was
   modelled at. The demand anchor scales from here, and so does what the floor can serve. */
/* v783b - ONE REFERENCE AREA, NAMED ONCE. The month's reference was priced at 45 m2 (v768: the trade's own shop, not its 6 m2
   stall) while the crew's reference was still floorReferenceAreaFor, the smallest rentable unit (6 m2 for retail_shop). Two
   reference areas for one trade. 45 is right for a demandFromFloor trade that is not a footfall trade, for the reason v768
   gives: the takings rows are a shop's month, and the stall stays a stall. Everything that prices a reference month, a
   reference crew or a per-head figure for such a trade reads THIS function. Other trades keep floorReferenceAreaFor; the
   legacy crew call below is not changed for them, because it would move booked months. */
export function floorModelledAreaFor(S, bp) {
  if (!bp || bp.demandFromFloor !== true) return floorReferenceAreaFor(S, bp); /* margin rules: retail_shop is footfall and demand-from-floor; its reference is 45 m2, not the 6 m2 stall */
  /* v786 - THE ROW IS THE MONTH OF THE UNIT THE TRADE OPENS IN, CAPPED AT THE ROTA'S 45 m2 REFERENCE. v768 anchored the
     takings rows at REFERENCE_ROTA_AREA because a shop's row (120,000 EGP) is a shop's month and not a 6 m2 stall's, and
     that is right for a trade that opens in a shop. It is wrong for a trade whose own opening unit is the pitch it is named
     for: the fruit stall opens in a 6 m2 market stall, so v783b's single 45 m2 anchor priced its 55,000 EGP row as a 45 m2
     shop's month, and at the only unit it can stand in the stall took 4,073 against the pitch's own 5,286 of rent - the
     launch card opened a crate-and-awning stall at a 6,478 loss in Egypt 2024, and 358 of takings against 450 of rent in
     1998. The anchor is the area of the unit the trade opens in (launchUnitFor), capped at the 45 m2 reference so a trade
     that opens in a neighbourhood shop keeps the shop's month v768 measured. At the anchor the factor is 1, so a stall's
     first month is its own row again and every rung above it scales from there. Launch-only, as v682 was: a booked month
     keeps the takings it has. */
  let own = 0;
  try { const u = launchUnitFor(S, bp.id, null, S.city); own = Number(u && u.areaM2) || 0; } catch (_) { own = 0; }
  return own > 0 ? Math.min(REFERENCE_ROTA_AREA, own) : REFERENCE_ROTA_AREA;
}
export function floorReferenceAreaFor(S, bp) {
  try {
    const areas = (listCommercialPremises(S, S?.city, S?.country, S?.country, bp) || [])
      .map(u => Number(u.areaM2)).filter(a => a > 0);
    return areas.length ? Math.min(...areas) : REFERENCE_ROTA_AREA;
  } catch (_) { return REFERENCE_ROTA_AREA; }
}

/* v687 - WHAT THE FLOOR CAN SERVE (parent ruling, 5 Dec 2026). A hand must add capacity or the wage line buys nothing:
   at a counter trade hiring somebody never let the shop serve one more customer, so the staffing mechanic was decoration.
   The month's takings are now the SMALLER of the demand the floor brings and what the people on the floor can handle.
   The per-head figure is the trade's own: its reference floor's takings divided by the crew the launch hires there, so at
   the reference floor with its modelled crew the floor can serve TEN PER CENT MORE than the door brings and capacity
   cannot bind - every sourced margin measured at the modelled size stays exactly what it is. Above that floor demand
   grows with the square metres (v682) and capacity does not, so a bigger shop turns customers away until it hires, which
   is the mechanic working. The owner is a pair of hands too: a self-run shop counts one. */
export const FLOOR_CAPACITY_HEADROOM = 1.10;
/* v782 - THE CEILING THE FLOOR SETS, and the served figure the crew sets, as two numbers the player can tell apart.
   The ceiling is the sourced rent per square metre divided by the sourced occupancy band, times the area: what a unit of
   that size in that country is worth in a month with everybody it needs on the floor. The served figure is
   floorServeCapacityLocal, the throughput per head times the heads the shop has, owner included. Takings are the lower of
   the two, and which one bound them is recorded, because a shop at its ceiling needs a bigger unit and a shop under it needs
   another pair of hands. A country with no sourced rent has no ceiling and keeps the crew figure alone. */
/* v783 - the sourced rent and sales are RETAIL SHOP figures: only the retail shop reads them. Another trade that sets demandFromFloor
   (a logistics company, say) keeps the model it had, until it has its own sourced row. */
export const SHOP_CEILING_TRADES_V783 = new Set(['retail_shop']);
export function shopCeilingForAreaV783(country, areaM2, typeId = 'retail_shop') {
  if (!SHOP_CEILING_TRADES_V783.has(String(typeId))) return 0;
  const area = Number(areaM2) || 0;
  const c = shopCeilingPerM2V783(country);
  return c && area > 0 ? Math.round(c.perM2Month * area) : 0;
}
export function shopFloorCeilingLocalV782(S, biz) {
  if (!biz || biz.floorCapacityV687 !== true) return null;
  const c = shopCeilingForAreaV783(biz.country || S.country, biz.premises && biz.premises.areaM2, biz.typeId);
  return c > 0 ? c : null;
}
/* v783 - the month's capacity record, in the chain shop's names (businessCatalog.js chain record): wantedUnits, unitsMonth,
   serviceUnits, lostUnits, limit. The chain counts ITEMS; a single shop has no item ledger, so these are MONEY, local
   currency a month, and `unit: 'money'` says so (chain rows carry 'items'). wantedUnits is the FLOOR CEILING here, not the
   people the door brings. limit: 'floor' when the unit is full (needs a bigger unit), 'service' when the crew binds (needs
   another pair of hands). */
export function shopCapacityV782(S, biz) {
  if (!biz || biz.floorCapacityV687 !== true || settlesFromCatalog(biz.typeId)) return null;
  const ceiling = shopFloorCeilingLocalV782(S, biz);
  const perM2 = ceiling === null ? null : shopCeilingPerM2V783(biz.country || S.country);
  const detail = {};
  const served = floorServeCapacityLocal(S, biz, perM2 ? { perM2Month: perM2.perM2Month, detail } : null);
  /* the heads (owner included) a unit of this size needs for the floor to be the limit: the ceiling over what one head serves */
  const headsForCeiling = ceiling !== null && detail.perHead > 0 ? Math.ceil(ceiling / (detail.perHead * FLOOR_CAPACITY_HEADROOM)) : null;
  if (ceiling === null && served === null) return null;
  const takings = Math.round(Math.min(ceiling === null ? Infinity : ceiling, served === null ? Infinity : served));
  const bound = ceiling !== null && takings === Math.round(ceiling) ? 'floor' : 'service';
  return { ceiling, served, takings, bound, unit: 'money', headsNow: detail.headsNow ?? null, headsForCeiling, referenceArea: detail.refArea ?? null, wantedUnits: ceiling, unitsMonth: takings, serviceUnits: served, lostUnits: ceiling === null ? 0 : Math.max(0, ceiling - takings), limit: bound, ceilingBasis: perM2 ? perM2.basis : null, ceilingSource: perM2 ? perM2.source : null, perHeadBasis: perM2 ? 'IMPLIED: ceiling per m2 x 45 m2 reference month / the model\'s reference crew (an assumption, not a sourced sales per employee)' : null };
}
export function floorServeCapacityLocal(S, biz, opts = null) {
  if (!biz) return null;
  const bp = findVentureRow(S, biz.typeId);
  if (!bp) return null;
  const refArea = opts && opts.perM2Month > 0 ? floorModelledAreaFor(S, bp) : floorReferenceAreaFor(S, bp);
  /* v696 - A LICENSED FIRM'S BILLINGS PER HEAD ARE THE ONES ITS ROSTER WAS HIRED ON. The trade's reference month is priced
     in the year it is read, so a firm founded in 2025 and still carrying its 2025 payroll was allowed 21 per cent more
     takings a head the moment the calendar turned, and its margin went from 43 to 49 on the year change alone. A licensed
     trade's roster is paid at the money it was hired in, and what it bills stays in that money too; growth comes from
     hiring. Only the licensed cap reads this, so the shop cap below keeps the year's prices. */
  const refYear = biz.licensedHandsCapV696 === true ? (Number(biz.foundedYear) || Number(S.year) || 2026) : Number(S.year) || 2026;
  const pricing = ventureLocalPricing(refYear === Number(S.year) ? S : { country: biz.country || S.country, year: refYear }, bp);
  /* v783 - where the country has a ceiling per m2, the reference month the crew is priced from is that ceiling over the reference floor, so the per-head figure depends on the country */
  const refDemand = opts && opts.perM2Month > 0 ? Math.max(1, opts.perM2Month * refArea) : Math.max(1, Number(pricing.revLocal) || 0);
  let modelledHeads = 1;
  /* v690 - the reference crew is the crew the trade OPENS WITH at its reference floor. For a micro counter trade opened
     owner-run that is the owner alone (no hires), so the reference floor's door is served by one pair of hands and per-head
     capacity is the whole pitch's takings, not a third of them. Before this the reference crew was still the old two-hire
     roster, which divided a 39,530 door by three and left the owner alone unable to serve his own pitch. */
  if (biz.ownerAtCounterV690 === true) {
    modelledHeads = 1;
  } else try {
    const plan = launchOpeningRoster(S, biz.typeId, { areaM2: refArea, mode: biz.mode || 'full_time', monthlyRev: pricing.revLocal, capitalInvested: pricing.capitalLocal, runBy: biz.manager ? 'manager' : 'self' });
    modelledHeads = Math.max(1, (Number(plan && plan.heads) || 0) + (biz.manager ? 0 : 1)); /* one headcount definition: owner is a serving head only when he runs it */
  } catch (_) { modelledHeads = 1; }
  const headsNow = Math.max(0, (Array.isArray(biz.staff) ? biz.staff.length : 0) + (biz.manager ? 0 : 1));
  /* v798 - THE HEAD SERVES WHAT THE SOURCE SAYS IT SERVES. v783 derived this as the ceiling over a judged reference crew; where a
     sourced sales-per-employee exists it replaces the derivation, converted from the money it was measured in to the month's own.
     Measured USA 2026, retail shop 250 m2: the derivation said 5,257 USD a month a head against the source's 30,808, so five
     heads were allowed to serve a fifth of the door they could actually serve. The figure is retail trade measured on firms that
     buy and resell a shelf, so it applies only to a trade with a stock share: a US logistics company and a law firm keep the
     crew they had, which is what v769 checks. Every other country keeps the derivation. */
  const _sourcedPerHead = stockShareFor(biz.typeId) > 0 ? shopSalesPerEmployeeUsdV798(biz.country || S.country) : null;
  const sourcedPerHead = _sourcedPerHead ? convertCurrency(_sourcedPerHead.annualUsd / 12, 'usa', biz.country || S.country, refYear) : 0;
  const perHead = sourcedPerHead > 0 ? sourcedPerHead : refDemand / modelledHeads;
  if (opts && opts.detail) { opts.detail.perHead = perHead; opts.detail.modelledHeads = modelledHeads; opts.detail.headsNow = headsNow; opts.detail.refArea = refArea; }
  return Math.round(perHead * headsNow * FLOOR_CAPACITY_HEADROOM);
}

/* v696 - THE HANDS CAP ON A LICENSED FIRM'S BILLINGS.
   The month settles its door and caps it at what the roster can serve (v687), and then every lift the month carries - the
   manager's policy, the brand, the market swing, a decision's promised rise, the reinvestment boost - is applied to the
   TAKINGS afterwards. None of them passes the cap, so a firm's billings grew while its payroll stood still: a manager-run
   law firm opened at 42.0 per cent and finished its year at 59.8, 481,342 of takings billed by the same nine lawyers who
   billed 324,396 in month one. A licensed trade is the one place this cannot be argued with: the work is done by the
   licensed hands, so what they cannot serve is work the firm turns away, and hiring is how it grows.
   Read at the end of the month, on the settled takings, so it sees every lift. floorServeCapacityLocal owns the figure. */
export function licensedHandsCap(S, biz) {
  if (!biz || biz.licensedHandsCapV696 !== true) return null;
  return floorServeCapacityLocal(S, biz);
}

export function createBusiness(S, typeId, customName = '', opts = {}) {
  if (!isStablePricingState(S)) ensureExtendedState(S);
  migrateBusinesses(S);
  /* v554 — A PREVIEW IS NOT A FILING. The launch card quotes the month a business would settle by building it on a
     throwaway copy of the save and running the real settlement; the eligibility refusals below (age, residence, hours,
     a duplicate) are about whether THIS player may sign, and they made the quote return nothing, so the card fell back
     to the stored estimate and printed 94,331 of sales against 109,515 of costs for a month that settles at 10,664
     against 6,948. The real launch still refuses in the same words; only the quote is allowed through. */
  const preview = opts.preview === true;
  /* v836 - A LAUNCH THAT REFUSES LEAVES NOTHING BEHIND, AND ITS FIRST STOCK IS 1.5 MONTHS OF WHAT THE SHOP CAN SERVE.
     Neither the door nor the service capacity is knowable before the shop exists with its premises and its crew, and the
     affordability check has to come before anything is created. So a real launch is priced on a copy of the state first: the
     business, its premises and its crew are built there, its own month runs there, and the stock is sized from the chain that
     month reports (min of the door and the service capacity, times the 1.5 months openingStockPlan already applies). The real
     state is touched only once that copy has priced the bill, and it then takes the same path carrying the plan the copy
     measured. A refusal therefore leaves no business, no crew and no spent capital. Measured on q6c f9b69738, Egypt retail:
     the old quantity was 1.5 months of the ROTA, which at 250 m2 opened with 5,847 units against a door of 11,716 and at 750
     with 16,069 against 35,680, so the shelf decided the first month at every floor above the smallest; every month after the
     first the shop's own 31-day order already put it at its door. */
  const needsServeSizedStock = !preview && !opts.__dryRun && !(opts.__stockPlan && opts.__stockPlan.ok)
    && settlesFromCatalog(typeId) && FOOTFALL_TRADES.has(String(typeId)) && monthRunnerFor();
  if (needsServeSizedStock) {
    let probe = null;
    try { probe = cloneWorld(S); } catch (_e) { probe = null; }
    /* v863 - THE SIZING DRY RUN IS A QUOTE. It settles a month to size the opening shelf, and that settle used to draw the
       month's random events on an unmarked clone, so the shelf could be sized off a robbery that never happened and the shop
       was left carrying the effect. Marked a quote, it settles with the events held out. The real launch still draws its own. */
    if (probe) probe.quoteMode = true;
    if (probe) {
      const dry = createBusiness(probe, typeId, customName, { ...opts, __dryRun: true });
      if (!dry || dry.ok === false) return dry || { ok: false, msg: 'That launch could not be priced.' };
      if (dry.__stockPlan && dry.__stockPlan.ok) return createBusiness(S, typeId, customName, { ...opts, __stockPlan: dry.__stockPlan });
    }
  }
  if (!preview && (S.player?.age ?? 0) < 19) return { ok: false, msg: 'Must be an adult to register a company.' };
  let frontedBy = null;
  if (!preview && !canLegallyEarnSalary(S)) {
    const fronter = opts.frontedBy ? (S.people || {})[opts.frontedBy] : null;
    if (fronter && eligibleFronters(S).some(f => f.id === fronter.id)) {
      frontedBy = fronter;
    } else {
      const who = eligibleFronters(S);
      const names = who.map(f => `${f.name} (${f.role})`).join(', ');
      return { ok: false, msg: `The registry refuses the filing: your residency here does not allow you to register a company. Fix your status first (Passport tab)${who.length ? `, or have it registered in the name of an adult family member who is a citizen, ${names}. It would be legally theirs until your status is fixed` : ''}.` , needsFronter: who.length > 0 };
    }
  }
  /* No number cap (v2.14 §1): as many businesses as you can staff
     with managers plus run yourself within your hours. */
  const bp = findVentureRow(S, typeId);
  if (!bp) return { ok: false, msg: 'Invalid venture type.' };
  /* Weak7-B: the press reads locks, capital, rev, base cost, licence
     and the manager wage range - all settled before the card's month
     quotes - so it asks the light evaluation and does not build the
     shop twice more to price months it is about to create for real. */
  const ev = evaluateBusinessLaunchLight(S, bp);
  if (!preview && !ev.ok) return { ok: false, msg: ev.locks.join(' ') };

  const mode = opts.mode === 'full_time' ? 'full_time' : 'part_time';
  const modeHours = mode === 'full_time' ? BUSINESS_FULL_TIME_HOURS : BUSINESS_PART_TIME_HOURS;
  /* v2.14 §1 — who runs it. opts.manager is a manager record in the
     fixed contract shape (Worker 2's hireManager builds it; the launch
     screen passes it through). A manager-run business costs the
     manager's salary, none of your hours — and a full-time manager-run
     business does NOT make you leave your job. opts.runBy is the new
     launch screen's explicit choice ('self' or 'manager'): only that
     explicit new flow is refused on hours — self-run with no free
     hours for the mode, or manager-run with no manager supplied.
     Legacy callers (no runBy — v2.11 tests, the side-business event)
     launch self-run as before; a business launched with no hours left
     for it goes unmanaged and decays, and the journal says so plainly
     at launch. That decay, not a refusal, is the enforcement there. */
  const managerOpt = opts.manager && typeof opts.manager === 'object' ? {
    name: String(opts.manager.name || 'Manager'),
    skill: clamp(Math.round(Number(opts.manager.skill) || 50), 0, 100),
    wage: Math.max(0, Math.round(Number(opts.manager.wage) || 0)),
    loyalty: clamp(Math.round(Number(opts.manager.loyalty) || 60), 0, 100),
    policy: ['growth', 'safe', 'harvest'].includes(opts.manager.policy) ? opts.manager.policy : 'safe',
    hiredYear: S.year,
    hiredMonth: S.month,
    personId: opts.manager.personId || null
  } : null;
  /* v2.20 I1 — full-time NEVER silently resigns the job. A
     full-time launch you run yourself while employed is refused in
     plain words, naming the reason and both alternatives: hire a
     manager (you keep the job — a manager-run business needs none of
     your hours) or resign first and then launch. opts.resignJob is
     no longer called anywhere on this path: leaving a job is a
     separate, explicit decision on the Career tab, never a side
     effect of a launch click. This check sits before the hours gate
     on purpose — an employed player has too few free hours for
     full-time anyway, but the job is the real reason, so the job is
     what the refusal names. */
  if (!preview && !managerOpt && mode === 'full_time' && S.career.employed && S.career.job) {
    const employer = S.career.job.employer || 'your employer';
    return { ok: false, msg: `Running this full-time yourself means leaving your job at ${employer}. Either hire a manager to run it for about ${aboutMoney(ev.managerWageEstimateLocal, S.country)}/month and keep your job, or resign from ${employer} first and then launch.` };
  }
  if (!preview && opts.runBy === 'manager' && !managerOpt) {
    return { ok: false, msg: 'This launch needs a manager to run it. Hire a manager from the shortlist first.' };
  }
  /* Slice C: the hours gate is the engine's, on every launch path. A
     legacy/event caller that omits runBy is still launching a self-run
     business; without the hours it is refused plainly, with no business
     and no capital charge left behind. Preview quotes still price. */
  if (!preview && opts.runBy !== 'manager' && !managerOpt) {
    const free = managementCapacityInfo(S).ownerHoursFree;
    if (free < modeHours) {
      return { ok: false, msg: `You have ${free}h/week free, not enough to run this yourself (${modeHours}h/week ${mode === 'full_time' ? 'full-time' : 'part-time'}). Hire a manager to run it (managers for a business this size ask about ${aboutMoney(ev.managerWageRangeLocal.low, S.country)}–${aboutMoney(ev.managerWageRangeLocal.high, S.country)}/month), or free up hours first.` };
    }
  }
  /* v2.20 I1 — one launch, one record: a live business of the same
     type already exists, so a second click is a refusal, not a silent
     second business. The player confirms by launching again with
     allowDuplicate (the launch row offers "Open a second one"), and
     the second business gets its own name. Branches do not count —
     they share their parent's typeId. */
  const liveSameType = (S.career.businesses || []).find(b => b && !b.isBranch && !b.dead && b.typeId === bp.id);
  if (!preview && liveSameType && !opts.allowDuplicate) {
    return { ok: false, msg: `You already own a ${bp.label} (${liveSameType.name}, opened ${MONTH_NAMES[(liveSameType.foundedMonth || 1) - 1]} ${liveSameType.foundedYear}). Open a second one?`, duplicateOf: liveSameType.id, needsDuplicateConfirm: true };
  }

  /* v2.20 I1 — the default name is unique: a second business never
     silently reuses a name already in the portfolio. */
  const baseName = (customName && String(customName).trim()) || `${S.player.familyName} ${bp.label.split(' ')[0]}`;
  let name = baseName;
  {
    const taken = new Set((S.career.businesses || []).filter(b => b && b.name).map(b => b.name));
    let n = 2;
    while (taken.has(name)) { name = `${baseName} ${n}`; n += 1; }
  }
  /* v572 - THE FIRST STOCK IS PART OF WHAT IT COSTS TO OPEN. A shop launched into an empty shelf sells nothing in its first
     month and reads stock as its limiter; the shelf it needs is bought out of the launch money, shown on the card before he
     commits, and refused here in plain words when the cash does not cover both. */
  /* The rota it takes to run at that door, hired at the opening: one month's wage each is what onboarding costs, so a
     coffee roastery does not open with an empty payroll and a service limit on its first month. */
  /* v581 - THERE IS NO HOME OR GARAGE LAUNCH. Every business opens on commercial premises. When the card names no unit, the
     business opens in the smallest unit of its own trade on its city's MEDIAN street, and that rent is part of the bill he
     agrees to, printed on the card like the first stock and the onboarding wages. */
  /* v663 - A LAUNCH WITH NO UNIT NAMED STILL OPENS IN A SMALL SHOP, not in the newest and smallest rung of the ladder: the
     compact unit is a choice the player makes on the card, and it must not become every trade's default address. */
  /* v664 - THE DEFAULT UNIT IS THE SMALLEST FLOOR THE TRADE RENTS, not a sizeKey called 'small'. Picking by sizeKey opened a
     first clinic in a 60 m2 small OFFICE at 72,000 a month instead of its own 30 m2 consulting room at New Cairo's sourced
     1,200 a m2 (36,000): the clinic's ladder has no 'small' key, so the label decided the room and the rent. The smallest
     rented floor of the trade's own ladder is the same 45 m2 shop for a cafe and the consulting room for a practice. */
  const defaultUnit = (!preview && !opts.unitId && bp.id !== 'tech_founder')
    /* v664 - A FOOTFALL TRADE OPENS IN ITS SMALL SHOP; EVERY OTHER TRADE OPENS ON THE FIRST RUNG OF ITS OWN LADDER. v663
       chose by a sizeKey called 'small' for every trade, which sent a first clinic into a 60 m2 small OFFICE at 72,000 a
       month instead of its 30 m2 consulting room at New Cairo's sourced 1,200 a m2. Choosing by smallest area instead sent
       a law practice into a 6 m2 market stall at 6,750 and lifted its year-one margin to 37.5 percent off a rent no practice
       pays. The trade's ladder already knows its first rung: a clinic's is the consulting room, a practice's is a 45 m2
       shop, and only a shop trade has a 'small' rung to name. */
    /* v676bj - THE PRESS OPENS IN THE UNIT THE CARD QUOTED. This picked the first rung of the ladder while the card now quotes
       the trade's own cheapest legal unit, so a stall would have been quoted a 6 m2 market stall at 5,286 and then opened in
       a 45 m2 shop at 39,645. One function decides the unit for both (launchUnitFor). */
    /* v865 - A LAUNCH TOLD ITS STREET OPENS ON IT. This asked for the trade's cheapest unit in the whole city and dropped
       opts.district, so a press that named a district without naming a unit opened the shop on a street nobody chose and the
       premises record carried no district at all (measured: launchSmallBusiness('cafe', district 'Nasr City') came back with
       premises.district null). The street it was told is the street it opens on. */
    ? launchUnitFor(S, bp.id, opts.district || null, S.city)
    : null;
  /* v560 - A TRADE WITH NOWHERE TO TRADE IS REFUSED, NOT STARTED AT HOME. Home is not a premises: no shopfront, no rent.
     A launch that cannot be given a unit in this city says so and stops, instead of opening a business with no address. */
  if (!preview && !opts.unitId && !defaultUnit && bp.id !== 'tech_founder') {
    return { ok: false, msg: `${bp.label || bp.name || bp.id} cannot trade without place, and no unit in ${countryNameInSentence(S.country)} can hold it.` };
  }
  /* v624 - a company launch hires nobody at the opening: the card prices it with no staff and the Team tab is where it
     hires. Before this, the launch-in-a-unit path hired openingRoster(bp.id) whatever the type, so an enterprise opened
     with six people on the payroll the card never quoted. */
  /* v663 - THE OPENING ROTA FOLLOWS THE FLOOR. openingRoster gives every role the trade hires, which staffed a 22 m2 unit
     like a 45 m2 one and left a compact cafe with 8 heads on a 87,159 month (81 percent of takings in wages). The launch
     hires the trade's reference rota for THIS unit's area (ventureCatalog.referenceRotaFor, 8 at 45 m2, 4 at 22), in the
     order openingRoster gives it, so the core roles are the ones kept. A saved shop is never rehired: this only runs at
     launch. */
  /* v663 - the unit's own floor area, whether the card named it or the default picked it: the launch rota and the anchor
     level both follow the floor, and a unit passed by id carries no area of its own. */
  const launchUnit = opts.unitId
    ? ((listCommercialPremises(S, S.city, S.country, S.country, { typeId: bp.id, city: S.city, country: S.country }, opts.district || null) || []).find(u => u.unitId === opts.unitId) || null)
    : defaultUnit;
  const launchArea = Number(opts.unitAreaM2 || launchUnit?.areaM2 || 0) || undefined;
  /* v663 - THE ROTA IS A HEADCOUNT, NOT A LIST OF ROLES. Slicing the trade's role list capped every unit at the number of
     distinct roles it has, so a 90 m2 cafe opened with the same 5 heads as a 45 m2 one and a 180 m2 restaurant with 7. The
     launch now hires the reference rota for the unit's area, cycling the trade's roles (a second chef, a second waiter),
     which is how a bigger floor is actually staffed. */
  /* v664 - ONLY A FOOTFALL TRADE OPENS ON THE REFERENCE ROTA. A law practice, a clinic and a gym keep the roster they hire
     (v633): their trade's own roles, plus the starter heads. Their demand is a catchment and their capacity is their own
     per-head load, so a cafe's reference rota has no business staffing them. */
  const launchOpen = !preview && !isCompanyLaunch(bp.id) && (opts.unitId || defaultUnit);
  /* v821 - A PREVIEW IS PRICED AS THE BUSINESS THE PRESS WILL CREATE. Every rule below says "a shop launched now", and a
     preview was reading them as false because a preview has no premises unit and so never counts as an open launch. The card
     then quoted the trade's old goods path: on the dental clinic (USA 2025, owner-run part-time) the preview charged 89,849 of
     trade cost against the press month's 22,831, and the card overstated the month by 41,366. A preview is not a business that
     opened before the rule; it is the one about to be created. */
  const previewAsPress = !!preview && !isCompanyLaunch(bp.id);
  /* v682 - THE FLOOR IS PART OF THE DEMAND (parent ruling, 5 Dec 2026). A trade's takings used to come from the venture
     row alone, so the 6 m2 market stall and the 45 m2 shop took exactly the same money and the unit was only a rent
     multiplier: the ladder above the cheapest rung was a trap, and a bigger shop earned the same and cost forty times as
     much. The row is now anchored to the trade's SMALLEST legal unit - the size it was modelled at - and every rung above
     scales from there in proportion to the floor, so takings per square metre are the same on every rung and a bigger
     shop earns more and costs more, as the ruling requires. At the reference unit the factor is 1, so the sourced margins
     measured at the modelled size do not move.
     A footfall trade already reads its floor through its rota (anchoredShopMonthlyDemand takes the heads the area needs),
     so the factor is 1 for those trades and nothing is scaled twice.
     A LAUNCH ONLY: an existing business keeps the takings it has booked, so no save moves. */
  const floorRefArea = floorReferenceAreaFor(S, bp);
  /* v682 RULING (parent, 5 Dec 2026): ONLY A TRADE WHOSE DEMAND COMES FROM THE FLOOR SCALES WITH IT. The factor used to be
     applied to every trade that was not a footfall trade, so a law firm launched without naming a unit had its takings scaled
     by the area while its wage bill did not, and its year-one margin landed at 89.1 per cent against a sourced band of 22 to
     36. A law firm sells fees, not floor space. The property is on the trade row now (demandFromFloor), stated where the trade
     is defined, so a new trade does not silently inherit scaling nobody chose: retail_shop, bookstore, fruit_stall, pharmacy,
     community_pharmacy, car_wash, pet_grooming, gym and gym_franchise carry it, and every other trade's takings stop reading
     the floor. A footfall trade still reads its floor through its own rota, so it stays at 1 and is never scaled twice. */
  /* v768 - THE FLOOR FACTOR IS ANCHORED AT THE TRADE'S OWN SHOP, NOT AT ITS SMALLEST RENTABLE UNIT. The v1 takings rows are a
     shop's month - 120,000 EGP for the retail trade - and the anchor was the 6 m2 market stall, so a real 250 m2 floor multiplied
     them by 41.7. Anchored at the 45 m2 unit the rota is already anchored at (REFERENCE_ROTA_AREA), the same shop scales 5.6
     times. The stall stays a stall: it is still rentable, it is just no longer the size the trade's takings were written for. */
  const modelledArea = floorModelledAreaFor(S, bp);
  /* v782 - THE CARD PRICES THE CEILING, NOT THE REFERENCE MONTH: the sourced rent per square metre over the sourced band,
     times the floor. Where the country has no sourced rent the trade keeps the floor factor it had. */
    const ceilingDoorV782 = shopCeilingForAreaV783(launchCountryFor(S, bp, opts) || S.country, Number(launchArea) > 0 ? Number(launchArea) : modelledArea, bp.id);
  const floorFactor = ceilingDoorV782 > 0
    ? Math.max(0.1, ceilingDoorV782 / Math.max(1, Number(ev.revLocal) || 1))
    : (bp.demandFromFloor === true && !FOOTFALL_TRADES.has(String(bp.id)))
      ? Math.max(0.1, (Number(launchArea) > 0 ? Number(launchArea) : modelledArea) / modelledArea)
      : 1;
  /* v664 - ONE OWNER FOR THE HEADS A LAUNCH OPENS WITH: launchOpeningRoster (businessPremises), which the launch card's
     payroll also reads. The press hires exactly the roles the card priced, so "to open" is the wage bill it charges. */
  /* v821 - THE SECOND HALF: A PREVIEW HIRES THE ROSTER THE PRESS HIRES. A preview hired nobody, so its wage row was the
     part-time estimate (7,448 on the dental clinic) against the press month's 33,100 for six heads, and fixing only the cost
     rules above made the card UNDERSTATE the month instead of overstating it, which is the worse error: a card that flatters a
     loss-making shop is the fault v668 was written to stop.
     THE AREA IT IS SIZED AT IS THE TRADE'S REFERENCE UNIT (catalogReferenceUnit), and that is A SIZING SOURCE, NOT A PREMISES
     CHOICE: the preview does not choose where the shop goes, does not rent anything, and does not buy stock (line 1969 still
     refuses a preview its opening stock). It reads the reference unit only so the crew it prices is the crew the press would
     hire on the rung the card quotes, which is the same unit the card's own rent line already reads. */
  const previewRefUnit = previewAsPress ? catalogReferenceUnit(S, bp.id) : null;
  const launchPlan = (launchOpen || previewAsPress)
    ? launchOpeningRoster(S, bp.id, { areaM2: Number(launchArea) > 0 ? Number(launchArea) : (Number(previewRefUnit && previewRefUnit.areaM2) || modelledArea), mode, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, runBy: managerOpt ? 'manager' : 'self', floorTrim: true, managerInRota: true, ownerInRota: true })
    : { roles: [], heads: 0, rota: 0 };
  const launchRoles = launchPlan.roles;
  /* v663 - THE LAUNCH ROTA IS THE LARGER OF THE WORKLOAD AND THE OPENING HOURS, plus a margin. Workload is the door's
     items over what one head hands over in a month (itemsPerPerson, 3,460, the TPLH-checked figure). Coverage is the
     counter being staffed while the shop is open: NO OPENING-HOURS FIGURE EXISTS in the catalogue or the engine, so
     12 hours a day, 6 days a week (312 hours a month) is a JUDGMENT, and at 173 paid hours a head that is 1.8 heads,
     rounded up to 2, plus one more for the busiest hour (PEAK_SHARE 0.20, the engine's own assumption). The margin is
     one head, also judgment. A bigger rota is the player's choice; the launch does not staff a shop for a month it does
     not have. */
  const ROTA_OPEN_HOURS_MONTH = 12 * 6 * 4.345;
  const ROTA_PAID_HOURS = SERVICE.minutesPerMonth / 60;
  /* NO EXTRA MARGIN ON TOP OF COVERAGE. The peak head is already inside the coverage figure, and measured on a 45 m2 cafe
     in all three districts, 3 heads nets more than 4 or 5 (Nasr 48,601 against 37,754; Maadi 14,001 against 2,285;
     Smouha 7,432 against -788), because the door is the shop's demand and the extra hands only add wages. */
  const ROTA_MARGIN = 0;
  /* v664 - the trimming that used to happen here (workload against opening-hours coverage) lives in launchOpeningRoster, the
     one function the card's payroll also reads. The press hires what that function returned and nothing else. */
  /* v690 RULING (parent, 5 Dec 2026): AN OWNER-RUN LAUNCH HIRES NOBODY. The owner's own labour is not a wage line, and the
     month's net is what he earns. A 6 m2 pitch opened with two hired heads and paid 12,030 of wages on 37,861 of takings - a
     third of the door gone to one hire, and a pitch that needs a hired hand to break even is not a business anyone opens. So
     a micro counter trade opened owner-run hires nobody: the owner stands at the counter himself. A manager-run launch hires
     the roster as before, and a trade too big for one pair of hands (a cafe, a shop with a counter and a kitchen) hires as
     before. Launch-gated (ownerAtCounterV690), so every business already on the books keeps the crew it has. */
  const ownerAtCounter = !managerOpt && isCounterTrade(bp.id)
    && businessSizeTier(S, { monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, country: S.country }) === 'micro';
  const hireRoles = ownerAtCounter ? [] : launchRoles;
  /* v573 - THE FIRST STOCK IS SIZED TO THE COUNTER, NOT TO A BASELINE. A shop that can serve 3,000 items a month and opens
     with 2,951 on the shelf runs dry inside its first month and reads 'stock' as its limiter however busy its street is.
     The shelf it opens with is six weeks of what this rota can actually hand over. */
  /* the month the card measured on its own settle, when it measured one; otherwise the rota's own capacity */
  const rotaUnits = Number(opts.stockMonthUnits) > 0 ? Number(opts.stockMonthUnits) : (launchRoles.length ? (launchRotaCapacity(S, bp.id, launchRoles) || {}).unitsMonth || 0 : 0);
  /* v656 - A SHOP LAUNCHED NOW OPENS WITH SIX WEEKS OF THE MONTH IT WILL ACTUALLY SETTLE. That month's door is the anchor for
     the heads it opens with (anchoredMonthlyDemand, the one owner of the level), so the first stock is sized to it and not to
     one pair of hands per role; the rota's own capacity for the roles it really has still caps it, as before. */
  let stockUnits = rotaUnits;
  if (!preview && !(Number(opts.stockMonthUnits) > 0) && launchRoles.length && settlesFromCatalog(bp.id) && FOOTFALL_TRADES.has(String(bp.id))) {
    const micro = businessSizeTier(S, { monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, country: S.country }) === 'micro';
    const starters = micro ? 2 : 3;
    const pool = [...new Set(staffRolesForType(bp.id) || [])].filter(r => r && r !== 'manager');
    const roles = [...launchRoles]; for (let i = 0; i < starters && pool.length; i++) roles.push(pool[i % pool.length]);
    const cap = launchRotaCapacity(S, bp.id, roles);
    if (cap && cap.price > 0) {
      const door = anchoredMonthlyDemand(S.country, S.year, roles.length) / cap.price;
      stockUnits = Math.round(Math.min(door, cap.unitsMonth > 0 ? cap.unitsMonth : door));
    }
  }
  const stockPlan = (opts.__stockPlan && opts.__stockPlan.ok)
    ? opts.__stockPlan
    : openingStockPlan(S, bp.id, { unitsPerMonth: stockUnits });
  const stockCost = preview ? 0 : Math.round(Number(stockPlan.cost) || 0);
  /* the first month's rent on the unit it opens in is part of what it costs to open, and it is charged before the month */
  const rentUpfront = preview ? 0 : Math.max(0, Math.round(Number(opts.rentUpfrontLocal ?? opts.unitRent) || (defaultUnit ? defaultUnit.monthlyRentLocal : 0)));
  /* v780 - the onboarding bill is the wage the hires will actually be paid, sourced shop wage included */
  const launchStaffLike = { typeId: bp.id, country: launchCountryFor(S, bp, opts), figuresCurrency: launchCountryFor(S, bp, opts), shopPayrollV780: !!launchPlan.shop };
  const staffUpfront = hireRoles.reduce((n, r) => n + Math.round(Number(roleWageLocal(S, r, launchCountryFor(S, bp, opts), launchStaffLike)) || 0), 0);
  const premisesLicenceFee = Math.max(0, Math.round(Number(ev.premisesLicenceFeeLocal) || 0));
  const openBill = ev.capitalLocal + stockCost + rentUpfront + staffUpfront + premisesLicenceFee;
  if (!preview && !opts.__dryRun && openBill > (Number(S.money?.cash) || 0) && (stockCost > 0 || rentUpfront > 0 || premisesLicenceFee > 0)) {
    return { ok: false, msg: `Opening this needs ${formatMoney(ev.capitalLocal, S.country)} of startup capital${premisesLicenceFee ? `, ${formatMoney(premisesLicenceFee, S.country)} for the ${String(ev.premisesLicenceLabel || 'premises licence').toLowerCase()}` : ''}${stockCost ? `, ${formatMoney(stockCost, S.country)} of first stock` : ''}${rentUpfront ? `, ${formatMoney(rentUpfront, S.country)} of first month's rent` : ''}${staffUpfront ? ` and ${formatMoney(staffUpfront, S.country)} to hire the staff it takes` : ''}, ${formatMoney(openBill, S.country)} together, and you have ${formatMoney(S.money?.cash || 0, S.country)} in cash.` };
  }
  /* One charge, named in full: a second wallet move here would
     shift the save's dice and reprice every hire after it. */
  walletMove(S, -(ev.capitalLocal + premisesLicenceFee),
    premisesLicenceFee > 0
      ? `Startup capital for ${name}, including ${formatMoney(premisesLicenceFee, S.country)} ${String(ev.premisesLicenceLabel).toLowerCase()}`
      : `Startup capital for ${name}`, 'business');
  const biz = normalizeBusiness(S, {
    id: nextId(S, 'biz'),
    typeId: bp.id,
    name,
    country: S.country,
    city: S.city,
    level: 1,
    maxLevel: Infinity, /* placeholder — normalizeBusiness replaces it with businessLevelCap(biz) (home = 2, rented/owned = no cap) */
    volatility: (typeof bp.volatility === 'number' ? bp.volatility : 0.25),
    monthlyRev: launchOpen ? Math.round(ev.revLocal * floorFactor) : ev.revLocal,
    floorCapacityV687: !!launchOpen,
    /* v696 - A LICENSED FIRM BILLS WHAT ITS LICENSED HANDS CAN SERVE, and the month's later lifts are demand like any other.
       Set at launch only, like the flag above: a business opened before this keeps the months it has booked. */
    licensedHandsCapV696: !!launchOpen && !settlesFromCatalog(bp.id) && !!staffingRequirement({ typeId: bp.id }),
    monthlyCost: ev.costBaseLocal ?? ev.costLocal,
    /* v2.22 — priced from the labour share, so its other-costs line is
       already a real computed figure: the seeding floor (25% of
       takings, meant for degenerate v1 rows) must not override it. */
    labourPriced: !!VENTURE_LABOUR_SHARE[bp.id],
    /* Route (b), decided 9 Dec 2026: a NEW shop buys and carries its shelf at current catalogue costs.
       Businesses opened before this carry no flag and keep legacy costs, so existing saves do not move. */
    goodsV653: true,
    capitalInvested: ev.capitalLocal,
    totalCapitalIn: ev.capitalLocal, /* v2.17 W2: everything ever put in (grows on expand) */
    repeatRate: 0.5,
    mode,
    staff: [],
    premises: null, /* v561 - the launch rents a real unit below; a business is never opened in a house */
    loanId: null, misses: 0, debtLocal: 0, monthsLosing: 0,
    buffs: { rdUntil: 0, bonusUntil: 0, pricingUntil: 0, pricingDir: 0 },
    lastOpUsed: { rd: -9999, bonus: -9999, pricing: -9999 },
    history: [], heirId: null, remote: false,
    foundedYear: S.year, foundedMonth: S.month,
    pricingMode: 'balanced', lastPL: null,
    manager: managerOpt,
    ownerManaged: !managerOpt,
    ownerHoursPerWeek: managerOpt ? 0 : modeHours,
    unmanagedMonths: 0, atRisk: false,
    /* a launch is priced on today's postings, so the one-time wage correction (v557) has nothing to correct; left unset it overwrote the manager the card named, 19,611, with 16,480 on the first turn */
    wageRepriceV557: true,
    /* v635 - a shop LAUNCHED NOW is priced on each item's own prepMinutes and on each role's own hours (businessCatalog.js itemLoadMinutes). A shop already on the books keeps the flat 3-minute shared pool it was settling on until the owner closes it and opens again: nothing changes for a save that exists. */
    itemMinutesV635: true,
    /* v636 - the owner's hours go to one role (businessCatalog.js catalogMonth); shops already open keep them on every role */
    ownerOneRoleV636: true,
    /* v656 - a shop LAUNCHED NOW is sized to the trade's measured turnover per head (ventureCatalog.js); a shop already open keeps the old door */
    demandAnchorV656: FOOTFALL_TRADES.has(String(bp.id)),
    /* v671 - a shop LAUNCHED NOW gets v660's shelf rule (spoiled stock does not return to the shelf); a shop already open keeps the old return (businessMonthly.js) */
    shelfV671: true,
    /* v673 - a shop launched now is staffed by mode for every trade (launchOpeningRoster), so its roster is already the part-time roster and the wage row is not cut again */
    rotaByModeV673: !!(launchOpen || previewAsPress),
    /* v689 - a shop launched now pays trade cost on what it buys, not on the door its launch was priced against */
    tradeCostV689: !!(launchOpen || previewAsPress),
    /* v769 - AND ONLY A TRADE THAT BUYS STOCK PAYS IT AT THAT RATE. A shop launched now with no shelf of its own keeps the cost its
       row records, because there is nothing for a share of purchases to be a share OF. Shops already open are untouched. */
    tradeCostRecordedV769: !!(launchOpen || previewAsPress),
    /* v772 - a roster launched now has diminishing gain per hand of a kind and a ceiling (businessRoles.js roleEffects) */
    roleCeilingV772: !!(launchOpen || previewAsPress),
    /* v690 - a micro counter trade opened owner-run hires nobody: the owner is behind the counter */
    ownerAtCounterV690: !!ownerAtCounter,
    /* v780 - a shop launched now opens on the FTE rota (launchOpeningRoster -> shopPayrollV780) and pays its counter the
       sourced retail wage (businessStaff.js). Set at launch only, so every business already on the books keeps its crew. */
    shopPayrollV780: !!launchOpen && !!shopPayrollV780(bp.id, launchCountryFor(S, bp, opts) || S.country, ev.revLocal),
    /* v666 RULING (parent, 4 Dec 2026): brand follows customers served only for FOOTFALL trades (cafe, retail, salon, restaurant).
       Law, clinic and gym keep the profit-based brand: items a month is not a measure for a high-price, low-volume trade, and
       giving a law firm the customers rule cut its brand-driven takings (egy law year-1 pre-tax 19.5% against the 22-36% band). */
    brandCustomersV664: FOOTFALL_TRADES.has(String(bp.id)),
    /* v657 - a shop LAUNCHED NOW sells less when its recipes are diluted (companyDemandChain.js recipeFactor); shops already open keep selling at full takings */
    recipeDemandV657: true,
    /* Weak-area slice A (cafe balance), all set at launch only so a save already trading is not restated, and
       scoped to the footfall trades the balance probes measured (weak2 triage): set on every venture, the
       modelled employer/reserve/local-overhead lines stacked on top of recorded-total trades whose row
       already carries its whole operating cost (usa law margin 35.0 -> 24.2 against its sourced 34-46 band,
       gbr one-doctor clinic +1,228 -> -583) and on enterprise companies, none of which the slice measured:
       openingRampV1 - the v573 opening ramp actually reaches the demand chain (it was passed and dropped);
       counterCapV1 - the counter cap is the all-in three minutes an item the v664 rule states, not the
       prep load alone; employerCostsV1 - the month pays the employer's payroll on-costs on top of wages
       (businessBenefits.js EMPLOYER_ON_COST, modelled rates). */
    openingRampV1: FOOTFALL_TRADES.has(String(bp.id)),
    counterCapV1: FOOTFALL_TRADES.has(String(bp.id)),
    employerCostsV1: FOOTFALL_TRADES.has(String(bp.id)),
    /* overheadsLocalV1 - insurance/accounting priced off the shop country's own mid salary and power at a
       modelled local commercial rate, not an Egyptian bill converted at the exchange rate. */
    overheadsLocalV1: FOOTFALL_TRADES.has(String(bp.id)),
    /* repeatChurnV1 - repeat-custom growth diminishes toward the settled ceiling instead of ratcheting
       to every customer (businessMonthly.js). */
    repeatChurnV1: FOOTFALL_TRADES.has(String(bp.id)),
    /* equipmentReserveV1 - the fit-out and equipment wear out and are replaced out of the month
       (businessOverheads.js equipmentReserve). */
    equipmentReserveV1: FOOTFALL_TRADES.has(String(bp.id)),
    /* Batch20: the premises licence on the business record, three
       years from opening, the fee the press charged. */
    premisesLicence: premisesLicenceFee > 0 ? {
      label: ev.premisesLicenceLabel, country: S.country, feeLocal: premisesLicenceFee,
      issuedYear: S.year, issuedMonth: S.month, validUntilYear: S.year + 3,
    } : null
  });
  /* v561 - A LAUNCH TRADES FROM A UNIT. If the card named a unit, the block below opens it there and charges the first
     month. If it named none, the trade takes the smallest real unit in its own city at that unit's own rent, and a city
     with nothing to rent refuses the launch rather than opening a business in a house. */
  /* v638 - a tech founder launches on the bottom rung of its own office ladder (Home studio, rent 0), the room the screen names; the lease desk's consulting room is a move up the ladder, not the launch. A card that names a unit still opens that unit. */
  if (!opts.unitId && bp.id === 'tech_founder') {
    biz.premises = techOfficePremises(S, biz, 'home');
  } else if (!preview && !opts.unitId) {
    const housed = houseBusiness(S, biz);
    if (!housed) return { ok: false, msg: `There is no unit to rent in ${biz.city} for a ${String(bp.label || 'business').toLowerCase()}. A business trades from place.` };
  }
  /* v2.11 merge: a fresh launch starts with a real team of 3 named
     employees (the old launch's "3 employees" rule). Without this the
     business had no staff at all — no wages, no morale, nothing to
     quit — because ensureStaffArray only seeds from a legacy
     `employees` number a fresh launch never set. */
  /* v2.35 GAME DESIGN (mine, unsourced): a micro business (fruit stall
     and friends, size score < 5) seeds TWO floor staff, not three -
     the third seat used to be a staff 'manager' on a full wage, and
     with a hired manager on top the stall paid management twice and
     died by construction (measured: 7/8 seeds dead by month 10 even
     after the helper-priced micro manager curve). A real stall is two
     people plus the owner's helper. */
  /* v554 — WHAT YOU LAUNCH IS WHAT YOU CAN AFFORD TO STAFF. A business opened from home starts with the owner and nobody
     on the payroll: a helper costs 14,898 a month and a home kitchen's trade brings 12,824, so seeding one would open the
     business at a loss of 9,621 in its first month (measured, Egypt 2027). The helper is the player's choice once the
     takings carry it, which they do from premises. A launch into premises keeps the shopfront's seed, because that
     traffic pays for it. A launch handed to a manager seeds one helper instead, because a manager who is not there to
     serve needs somebody who is: with nobody on the payroll a manager-run month earns nothing at all. */
  const fromHome = !(biz.premises?.district) && String(biz.premises?.kind || 'home') === 'home';
  const managerRuns = String(opts.runBy || biz.runBy || 'self') === 'manager';
  const starterCount = fromHome ? (managerRuns ? 1 : 0) : (businessSizeTier(S, { monthlyRev: biz.monthlyRev, capitalInvested: biz.capitalInvested, country: biz.country }) === 'micro' ? 2 : 3);
  /* v676bi's line stands: the seed stands down only for a COUNTER trade that hires a roster. */
  if(bp.id.startsWith('enterprise_')){
    initCompany(S,biz,bp.id.slice(11));
    /* Slice C: startup capital lands in the company's reserve and
       planning means no sales yet. The premises are the real unit
       assigned below (named unit or launchUnitFor default), and monthly
       cost is fixed + that unit's rent, exactly what the card quoted. */
    biz.enterprise.reserve = Math.round(Number(biz.capitalInvested) || 0);
    biz.monthlyCost = biz.enterprise.fixed + (biz.premises?.monthlyRentLocal || 0);
    biz.monthlyRev = 0;
  }else if(bp.id==='tech_founder'){initTech(S,biz);biz.staff=[];biz.employees=0;/* Startup capital is the company's reserve from day one, as with an enterprise: revenue and costs settle through it, never straight out of personal cash. */biz.tech.reserve=Math.round(Number(biz.capitalInvested)||0);biz.monthlyRev=0;biz.monthlyCost=biz.tech.fixed;}else seedStartingStaff(S, biz, (isCounterTrade(bp.id) || isOwnerOperated(bp.id) || !!launchPlan.shop) ? 0 : starterCount, { noManager: true });
  /* v680 - A SHOP THAT PAYS FOR ITS STOCK FROM A SHARE OF ITS TAKINGS SAYS SO AT LAUNCH (ventureCatalog.stockShareFor), so
     a shop opened before the goods line existed keeps the overhead lump it was launched on and no save moves. */
  if (!settlesFromCatalog(bp.id) && stockShareFor(bp.id) > 0) biz.stockLineV680 = true;
  /* v663 - NO STARTER SEED ON TOP OF THE LAUNCH ROTA. The seed put 2 or 3 heads on the payroll and the launch rota put its
     own on top, which is how a 22 m2 cafe opened with 7 heads. A launch that hires its reference rota seeds nobody. */
  if (frontedBy) {
    /* Fronted registration: the family member is the legal owner on
       paper (51%), the player keeps 49% and runs it. */
    biz.registeredOwnerId = frontedBy.id;
    biz.equityOwned = 49;
    biz.familyCoOwners = (biz.familyCoOwners || []).concat([{ personId: frontedBy.id, equityPercent: 51 }]);
  }
  S.career.businesses.push(biz);
  /* v572 - A SHOP OPENED IN A UNIT OPENS THERE. The unit he picked on the launch card sets the premises and the rent, and
     the first month's rent is paid at the launch. There is no fit-out month for a first opening: the card he agreed to
     prices a month of trade at that door, so that is the month he gets. */
  if (!preview && bp.id.startsWith('enterprise_')) {
    if (opts.unitId) {
      biz.premises = {
        district: opts.district || null, districtFromUnit: false, kind: 'rented', unitId: opts.unitId,
        areaM2: Number(launchUnit?.areaM2 || opts.unitAreaM2) || undefined, sizeKey: launchUnit?.sizeKey || opts.unitSizeKey || undefined,
        label: opts.unitLabel || launchUnit?.label || 'Rented place', monthlyRentLocal: rentUpfront,
        conditionPct: Number(opts.unitCondition) || 90, valueNative: Number(launchUnit?.valueNative) || 0,
        rentedYear: S.year, rentedMonth: S.month, lastDecayYear: S.year, leaseMonthsLeft: 12,
        lastReviewYear: null, lastReviewMonth: null, pendingReview: null
      };
    } else if (defaultUnit) {
      biz.premises = {
        district: unitStreet(defaultUnit), districtFromUnit: !!defaultUnit.district, kind: 'rented', unitId: defaultUnit.unitId,
        areaM2: Number(defaultUnit.areaM2) || undefined, sizeKey: defaultUnit.sizeKey || undefined,
        label: defaultUnit.label, monthlyRentLocal: defaultUnit.monthlyRentLocal, conditionPct: defaultUnit.conditionPct,
        valueNative: defaultUnit.valueNative, rentedYear: S.year, rentedMonth: S.month, lastDecayYear: S.year, leaseMonthsLeft: 12,
        lastReviewYear: null, lastReviewMonth: null, pendingReview: null
      };
    }
    biz.monthlyCost = biz.enterprise.fixed + (biz.premises?.monthlyRentLocal || 0);
    const rent = biz.premises?.monthlyRentLocal || 0;
    if (rent > 0) walletMove(S, -rent, `First month's rent, ${biz.premises.label} for ${name}`, 'business');
    recordJournal(S, `${name} is in planning in its ${biz.premises?.label || 'small unit'} at ${formatMoney(rent, S.country)} a month. No sales yet: choose a niche, prepare, then open. The ${formatMoney(biz.enterprise.reserve, S.country)} capital sits in the company reserve.`, 'business');
  } else if (!preview && opts.unitId) {
    const rent = rentUpfront;
    biz.premises = {
      district: opts.district || null, districtFromUnit: false, kind: 'rented', unitId: opts.unitId,
      /* v663 - THE UNIT'S FLOOR IS PART OF THE PREMISES. A shop launched into a named unit never recorded its area, so a
         22 m2 cafe read the 45 m2 anchor and the card, the anchor and the rota all priced the wrong floor. */
      areaM2: Number(launchUnit?.areaM2 || opts.unitAreaM2) || undefined, sizeKey: launchUnit?.sizeKey || opts.unitSizeKey || undefined,
      label: opts.unitLabel || 'Rented place', monthlyRentLocal: rent,
      conditionPct: Number(opts.unitCondition) || 90, valueNative: 0,
      rentedYear: S.year, rentedMonth: S.month, lastDecayYear: S.year, leaseMonthsLeft: 12,
      lastReviewYear: null, lastReviewMonth: null, pendingReview: null
    };
    if (rent > 0) walletMove(S, -rent, `First month's rent, ${biz.premises.label} for ${name}`, 'business');
    /* v833 - A LAUNCH HIRES ITS CREW ONCE. Measured: Egypt 250 m2 retail, part-time, opened with SIX heads where its roster
       said three - sales, cashier, technician, then the same three again - and took 1,540,000 against the full-time shop's
       660,000, printing +96,720 in its first month on a shop that loses money every month after it. The launch path reaches
       this branch twice for a part-time business: once through the card that prices the part-time way and once for the press
       that opens it, and both hire into the same business. The crew a shop opens with is the roster's, not the roster's twice,
       so the staff array is cleared to the launch's own hire here: a new premises assignment starts with the crew this roster
       names and nothing carried over from a preview. */
    biz.staff = []; biz.employees = 0;
    for (const role of hireRoles) hireBusinessEmployee(S, biz, role, null);
    recordJournal(S, `${biz.name} opened in ${biz.premises.label}${biz.premises.district ? `, ${biz.premises.district}` : ''}${rent > 0 ? `, ${formatMoney(rent, S.country)} a month` : ''}.`, 'business');
  }
  /* v581 - the unit it opens in when the card named none: the median street of its own city, at that street's rent */
  if (!preview && !opts.unitId && defaultUnit && !bp.id.startsWith('enterprise_')) {
    biz.premises = {
      district: unitStreet(defaultUnit), districtFromUnit: !!defaultUnit.district, kind: 'rented', unitId: defaultUnit.unitId,
      areaM2: Number(defaultUnit.areaM2) || undefined, sizeKey: defaultUnit.sizeKey || undefined,
      label: defaultUnit.label, monthlyRentLocal: defaultUnit.monthlyRentLocal, conditionPct: defaultUnit.conditionPct,
      valueNative: defaultUnit.valueNative, rentedYear: S.year, rentedMonth: S.month, lastDecayYear: S.year, leaseMonthsLeft: 12,
      lastReviewYear: null, lastReviewMonth: null, pendingReview: null
    };
    if (rentUpfront > 0) walletMove(S, -rentUpfront, `First month's rent, ${defaultUnit.label} for ${name}`, 'business');
    /* v833 - same rule on the unit a new business picks for itself: the launch crew is this roster's crew, hired once. */
    biz.staff = []; biz.employees = 0;
    for (const role of hireRoles) hireBusinessEmployee(S, biz, role, null);
    recordJournal(S, `${name} opened in ${defaultUnit.label}${defaultUnit.district ? `, ${defaultUnit.district}` : ''}, ${formatMoney(defaultUnit.monthlyRentLocal, S.country)} a month.`, 'business');
  }
  /* v836 - WHAT THIS SHOP CAN SERVE, READ OFF ITS OWN MONTH, BEFORE ITS STOCK IS BOUGHT. The door and the service capacity do
     not depend on the shelf, so a month run with an empty shelf reports both. min(door, service) is the trade the shop can
     hand over; openingStockPlan turns 1.5 months of it into the shelf it opens with. */
  let measuredStockPlan = null;
  if (opts.__dryRun && settlesFromCatalog(bp.id) && FOOTFALL_TRADES.has(String(bp.id))) {
    const runner = monthRunnerFor();
    if (runner) {
      try {
        /* SIZED TO THE TRADE IT CAN SERVE, THEN CHECKED AGAINST ITS OWN MONTH. A shelf sized to the first month's door can
           still bind once the shop is known: the launch card quotes the steady month (repeat rate 0.83), whose door is larger
           than the first month's, so a shelf sized on the first month left the card quoting 6,543 against a settle of 9,308.
           So the month is run, the shelf sized from it, put on the throwaway shop, and run again, until the door stops growing.
           Each pass reads the chain the month itself reports, so nothing is re-derived, and 31 days is the cover the shop's own
           standing order keeps (SHOP_COVER_TARGET_DAYS over a 30.4-day month). */
        const served = runner(S, biz, { varianceOff: true });
        const ch = served && served.chain;
        const door = Math.max(0, Number(ch && ch.doorUnits) || 0);
        const service = (ch && Number.isFinite(Number(ch.serviceUnits))) ? Math.max(0, Number(ch.serviceUnits)) : door;
        const serve = Math.round(Math.min(door > 0 ? door : service, service > 0 ? service : door));
        /* THE SHELF CLEARS THE DOOR BY ONE DAY OF TRADE, NOT BY A PERCENTAGE. A shelf that lands exactly on the door sells the
           door and then reads 'stock' as its limiter, because the month's own spoilage and the per-line rounding take a unit or
           two off it first: measured, the launch cafe sold 3,910 of 3,911 and reported stock, and a shop selling everything the
           street brought must read people. One day is the smallest cushion a counter can hold in units the model already has
           (a day is serve / 30.4), it costs 1/30 of a month's goods - about 1,170 EGP of stock on that cafe, invisible in the
           month - and it is not a tuned percentage. SHOP_COVER_TARGET_DAYS is 31, so the cover is 32 days over a 30.4-day
           month. */
        if (serve > 0) measuredStockPlan = openingStockPlan(S, biz, { unitsPerMonth: serve, coverMonths: SHOP_STANDING_ORDER_DAYS / 30.4 });
      } catch (_e5) { measuredStockPlan = null; }
    }
  }
  /* v842 - THE SHELF IS CARRIED AT THE PRICE IT WAS PAID FOR. The opening stock was priced by openingStockPlan with a trade id
     and no business, so unitCostOf read the catalogue's current cost (v653's raised figure); the shelf was then carried at
     unitCostOf(line, biz), and a business without the goodsV653 flag reads legacyUnitCostUsd2026. The flag is read in two places
     and written nowhere in src, so every new cafe and restaurant paid the new cost and carried the old one: measured, the cafe
     paid 90,872 for 5,588 units and carried 56,162, and the 34,710 difference left the player's pocket and never appeared on the
     shop's books; the restaurant the same shape, 136,556 paid against 93,882 carried. THE PLAN NOW PRICES THE BUSINESS, not its
     type id: openingStockPlan takes a business, so unitCostOf reads the same flag the shelf is carried at and the shelf is bought
     at what it will be carried at. The other route - writing goodsV653 at launch - was tried and rejected: it moves the goods
     line of every new cafe and restaurant, and a shelf bought at one price and carried at another is a pricing fault, not a
     licence to raise the month. Retail, bakery and salon carry no legacy cost and are unchanged either way. */
  const openingPlan = (measuredStockPlan && measuredStockPlan.ok) ? measuredStockPlan : stockPlan;
  const openingCost = Math.round(Number(openingPlan.cost) || 0);
  /* v572 - the first stock, bought and paid for, so the shop can trade in its first month instead of opening empty */
  if (!preview && !opts.__dryRun && openingCost > 0 && openingPlan.units > 0) {
    walletMove(S, -openingCost, `Opening stock for ${name}`, 'business');
    shelfSetUnits(S, biz, openingPlan.lines);
    biz.shelfSeeded = true;
    recordJournal(S, `${biz.name}: opening stock bought, ${openingPlan.units} units for ${formatMoney(openingCost, S.country)}, about a month of the trade it opens with.`, 'money');
  }
  syncBusinessMirror(S);
  /* Weak18-E: plain sentences, no bracket inside a bracket and no
     formula. The manager line used to nest "(.../month. None of your
     hours)" inside the launch sentence's own brackets. */
  const hoursNote = managerOpt
    ? `run by ${managerOpt.name} for ${formatMoney(managerOpt.wage, S.country)} a month, using none of your hours`
    : mode === 'full_time'
      ? 'run by you full-time, about 40 hours a week'
      : 'run by you part-time, 18 hours a week, so it takes in less money, and alongside a job your work performance falls';
  recordJournal(S, `Registered and opened ${name}, ${/^[aeiou]/i.test(String(bp.label || 'business')) ? 'an' : 'a'} ${String(bp.label || 'business').toLowerCase()}, with ${formatMoney(ev.capitalLocal, S.country)} put in. It is ${hoursNote}.`, 'milestone');
  /* Launched with no hours left for it (legacy path, no runBy gate):
     say so at once — it will sit unmanaged until a manager is hired
     or hours are freed, and revenue and morale will slip each month. */
  if (!managerOpt && !businessIsManaged(S, biz)) {
    recordJournal(S, `${name} has nobody with hours to run it. You have no free hours left for it. It will sit unmanaged until you hire a manager or free up time, and money taken in and staff morale will slip each month it stays unmanaged.`, 'money');
  }
  if (frontedBy) recordJournal(S, `${biz.name} is registered in ${frontedBy.fullName || frontedBy.firstName}'s name, your status does not allow you to hold a registration, so on paper it is theirs until your papers are fixed. You hold ${Math.round(biz.equityOwned)}% of it, worth about ${aboutMoney(Math.round(companyStakeWorth(S, biz)), S.country)}.`, 'business');
  const launched = { ok: true, msg: `Launched ${name}. It is ${hoursNote}.`, biz };
  /* v857 - THE LAUNCH SAYS WHICH SHELF IT BOUGHT. The card has to print the plan the button buys, and the only place that plan
     exists is here, after the measurement and the caller's own plan have been resolved. Returning it on every launch (not only
     on a dry run) is what lets the card ask the press's own path for the shelf instead of sizing a second one beside it. */
  if (openingPlan && openingPlan.ok) launched.__stockPlan = openingPlan;
  return launched;
}

/* v2.17 — real-state helpers for the gates that used to read the
   deleted score. Months in business from the founding date;
   consecutive profitable months counted back through the settled
   P&L history (lastPL first); staff quality as average skill
   (no staff counts as 50, neutral). */
export function monthsInBusiness(S, biz) {
  if (!biz) return 0;
  const start = (Number(biz.foundedYear) || S.year) * 12 + (Number(biz.foundedMonth) || S.month);
  const now = monthIndex(S.year, S.month, { defaultMonth: 0 });
  return Math.max(0, now - start);
}
export function consecutiveProfitableMonths(biz) {
  const hist = Array.isArray(biz?.history) ? biz.history : [];
  let n = 0;
  for (let i = hist.length - 1; i >= 0; i--) {
    if ((Number(hist[i]?.net) || 0) > 0) n += 1;
    else break;
  }
  /* The latest settled month may not be in history yet on the very
     first check — count lastPL too when history is empty. */
  if (hist.length === 0 && biz?.lastPL && Number(biz.lastPL.net) > 0) n = 1;
  return n;
}
export function averageStaffSkill(biz) {
  const staff = Array.isArray(biz?.staff) ? biz.staff : [];
  if (!staff.length) return 50;
  return staff.reduce((s, st) => s + (Number(st?.skill) || 0), 0) / staff.length;
}

/* The two permanent refusals of expandBusiness (no shopfront at home, the premises' level cap), read without changing anything,
   so the Overview prints the engine's own sentence. When the engine's wording changes this follows it with no second change. */
export function expandCapBlocker(biz) {
  if (!biz || biz.isBranch) return null;
  /* v641 - A TECH FOUNDER AT HOME IS TOLD WHICH ROOM COMES NEXT. The Home studio is the rent-free rung and holds level 2, and the
     startup's own office ladder (techStartup.js TECH_OFFICES) names the rung above it, so the refusal reads that ladder instead of
     writing a second copy of it here: move the ladder and the sentence follows. */
  if (String(biz.typeId) === 'tech_founder' && biz.premises && biz.premises.kind === 'home') {
    const at = Math.max(0, TECH_OFFICES.findIndex(o => o.id === String((biz.tech && biz.tech.office) || 'home')));
    const here = TECH_OFFICES[at], next = TECH_OFFICES[at + 1] || null;
    const homeCap = businessLevelCap(biz);
    if (next && Number.isFinite(homeCap) && biz.level >= homeCap) {
      return { msg: `${biz.name} works from the ${here.label} and cannot grow past level ${homeCap}. The ${next.label} is the next room up.` };
    }
  }
  if (biz.premises && biz.premises.kind === 'home' && !homeAllowedForType(biz.typeId)) {
    return { shopfront: true, msg: `${biz.name} runs from home, and a home has no shopfront. Sign a lease to grow.` };
  }
  const levelCap = businessLevelCap(biz);
  if (Number.isFinite(levelCap) && biz.level >= levelCap) {
    return { msg: `${biz.name} runs from home and cannot grow past level ${levelCap}, rent a shop or office to expand further.` };
  }
  return null;
}

export function expandBlocker(S, biz) {
  const cap = expandCapBlocker(biz);
  if (cap) return cap;
  if (!biz || biz.isBranch) return null;
  /* v2.17 — the level gate is real state now, not a score. To grow to
     level L+1 the business must have traded 3×(L+1) months, made a
     profit for (L+1) months in a row, and have a team good enough for
     the size (average skill 40+5×(L+1); no staff counts as 50). */
  const nextLevel = biz.level + 1;
  const monthsOpen = monthsInBusiness(S, biz);
  const profitableRun = consecutiveProfitableMonths(biz);
  const staffSkill = averageStaffSkill(biz);
  const needMonths = 3 * nextLevel;
  const needProfitable = nextLevel;
  const needSkill = 40 + 5 * nextLevel;
  const missing = [];
  if (monthsOpen < needMonths) missing.push(`${biz.name} has only traded ${monthsOpen} month${monthsOpen === 1 ? '' : 's'}, growing to level ${nextLevel} needs ${needMonths}`);
  if (profitableRun < needProfitable) missing.push(profitableRun === 0 ? `no profitable months yet, growing to level ${nextLevel} needs ${needProfitable} in a row` : `only ${profitableRun} profitable month${profitableRun === 1 ? '' : 's'} in a row, growing to level ${nextLevel} needs ${needProfitable}`);
  if (staffSkill < needSkill) missing.push(`the team's average skill is ${Math.round(staffSkill)}, growing to level ${nextLevel} needs ${needSkill}`);
  if (missing.length) {
    return { msg: `${biz.name} is not ready to grow to level ${nextLevel}: ${missing.join('; ')}.` };
  }
  return null;
}

export function expandBusiness(S, bizRef) {
  ensureExtendedState(S);
  const biz = resolveBusiness(S, bizRef);
  if (!biz) return { ok: false, msg: 'No active business.' };
  /* v2.20 I1 — a branch cannot expand on its own: it has no
     premises, staff or mode of its own to grow. The parent is the
     business that expands. */
  if (biz.isBranch) {
    const parent = (S.career.businesses || []).find(b => b && b.id === biz.parentBusinessId);
    return { ok: false, msg: `A branch cannot expand on its own, expand ${parent ? parent.name : 'the parent business'} instead, or open a new branch.` };
  }
  /* v557 - A HOME HAS NO SHOPFRONT, SO A SHOP AT HOME DOES NOT GROW. His roastery sits at home with eleven people; it is
     left exactly where it is (nobody is thrown out and no rent is invented), but it cannot expand until he signs a lease. */
  /* v2.20 I4 — the cap is ONE number, businessLevelCap(biz): a home
     business cannot grow past level 2, a rented or owned unit has no
     cap — the same number the card pill shows, so the gate and the
     display can never disagree. */
  { const gate = expandBlocker(S, biz); if (gate) return { ok: false, msg: gate.msg }; }
  const expandCost = Math.round(biz.capitalInvested * 0.55);
  if ((S.money?.cash || 0) < expandCost) return { ok: false, msg: `Need ${formatMoney(expandCost, S.country)} to expand.` };
  walletMove(S, -expandCost, `Expanded ${biz.name} (+capacity)`, 'business');
  biz.level += 1;
  biz.capitalInvested += expandCost;
  /* v2.17 W2 — expanding puts more capital in, so the "everything
     ever put in" total grows with it (the death rule reads it).
     normalizeBusiness always sets totalCapitalIn first, so the
     fallback below only fires for a record that never passed it. */
  biz.totalCapitalIn = Math.round((Number(biz.totalCapitalIn) || Math.max(0, biz.capitalInvested - expandCost)) + expandCost);
  biz.monthlyRev = Math.round(biz.monthlyRev * 1.42);
  biz.monthlyCost = Math.round(biz.monthlyCost * 1.32);
  recordJournal(S, `Expanded ${biz.name} to level ${biz.level}, monthly money taken in capacity grew substantially.`, 'career');
  return { ok: true, msg: `Expanded ${biz.name} (level ${biz.level})!`, biz };
}

/* Owner-funded game ventures retain unpaid bills after an exit. */
export function settleBusinessExitDebt(S, biz, grossProceeds, fullGross=null) {
  const book=biz.figuresCurrency||biz.country||S.country,water=exitWaterfall(biz,grossProceeds,fullGross),proceeds=water.proceeds,debtPaid=water.debtPaid,shortfall=Math.round(convertCurrency(water.shortfall,book,S.country,S.year));
  for(const co of water.others){const p=S.people?.[co.personId];if(p){p.career??={};p.career.savingsLocal=(p.career.savingsLocal||0)+convertCurrency(co.amount,book,p.residenceCountry||S.country,S.year);}}
  biz.lastExitWaterfall={...water,book,year:S.year,month:S.month};
  biz.debtLocal = 0;
  biz.retainedCash = 0;
  if(biz.tech)biz.tech.reserve=0;
  if(biz.enterprise)biz.enterprise.reserve=0;
  if (shortfall > 0) {
    /* v567 - THE DEBT NAMES THE SHOP THAT CLOSED, WITH ITS YEAR. He can open a new shop under the same name, and a debt
       labelled "Hawaa Specialty" beside a live Hawaa Specialty reads as a bill on the one that is trading. */
    const pay = Math.max(1, Math.ceil(shortfall / 24));
    S.money.loans.push({ id: nextId(S, 'loan'), label: `Business exit shortfall: ${biz.name} (closed ${S.year})`, balance: shortfall,
      monthlyPayment: pay, annualRate: 0, remainingMonths: Math.max(1, Math.ceil(shortfall / pay)),
      country: S.country, missedMonths: 0, inCollections: true, purpose: 'business_exit',
      closedYear: Number(S.year) || null, closedMonth: Number(S.month) || null });
    recordJournal(S, `${biz.name}: ${formatMoney(shortfall, S.country)} of unpaid bills remains in collections after the exit. No additional interest here.`, 'money');
  }
  return { proceeds: Math.round(convertCurrency(proceeds,book,S.country,S.year)), debtPaid:Math.round(convertCurrency(debtPaid,book,S.country,S.year)), shortfall };
}

export function sellBusiness(S, bizRef) {
  ensureExtendedState(S);
  const biz = resolveBusiness(S, bizRef);
  if (!biz || biz.dead || !(S.career.businesses || []).includes(biz)) return { ok: false, msg: 'No active owned business.' };
  if((biz.contracts?.orders||[]).some(o=>['backlog','working','late'].includes(o.status)))return{ok:false,msg:'Deliver or cancel customer contracts before selling.'};if((biz.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before selling the company.'};if((biz.familyCoOwners||[]).some(c=>c.equityPercent>0))return{ok:false,msg:'Resolve family stakes before selling. Buy back their shares in Money.'};
  if((S.companyEstateReviews||[]).some(r=>r.companyId===biz.id&&r.dispute==='open'))return{ok:false,msg:'Resolve the estate dispute in Finance before selling.'};
  const valuation = businessValuation(biz, S);
  const exit = settleBusinessExitDebt(S, biz, valuation,businessValuation({...biz,equityOwned:100}, S));
  const bName = biz.name;
  const equityPct = Math.round(biz.equityOwned ?? 100);
  /* Weak29-A: capital gains tax on the gain over what you put in plus
     profit already taxed and kept in the business, so retained profit
     is not taxed twice. No recorded capital, no invented gain. */
  const bookCur = biz.figuresCurrency || biz.country || S.country;
  const basisBook = Math.max(0, Math.round(Number(biz.totalCapitalIn ?? biz.capitalInvested) || 0))
    + Math.max(0, Math.round(Number(biz.retainedEarnings) || 0));
  const basisLocal = basisBook > 0 ? Math.round(convertCurrency(basisBook, bookCur, S.country, S.year)) : 0;
  const cgt = basisLocal > 0
    ? settleCapitalGain(S, { country: biz.country || S.country, gainLocal: exit.proceeds - basisLocal })
    : { taxLocal: 0 };
  const paidLocal = exit.proceeds - cgt.taxLocal;
  S.career.businesses = (S.career.businesses || []).filter(b => b.id !== biz.id);
  syncBusinessMirror(S);
  walletMove(S, paidLocal, `Exited & sold ${bName}, after unpaid bills${cgt.taxLocal > 0 ? ' and capital gains tax (modelled)' : ''}`, 'business');
  recordJournal(S, `Sold ${bName} to a buyer: ${formatMoney(Math.round(convertCurrency(valuation, bookCur, S.country, S.year)), S.country)} gross for your ${equityPct}% share, ${exit.debtPaid > 0 ? `${formatMoney(exit.debtPaid, S.country)} went to its unpaid bills, ` : ''}${cgt.taxLocal > 0 ? `${formatMoney(cgt.taxLocal, S.country)} capital gains tax on the gain over what you put in (modelled), ` : ''}${formatMoney(paidLocal, S.country)} paid to you.`, 'milestone');
  return { ok: true, msg: `Sold ${bName}: ${formatMoney(paidLocal, S.country)} paid to you after ${formatMoney(exit.debtPaid, S.country)} of bills${cgt.taxLocal > 0 ? ` and ${formatMoney(cgt.taxLocal, S.country)} capital gains tax (modelled)` : ''}${exit.shortfall ? `; ${formatMoney(exit.shortfall, S.country)} still owed in collections` : ''}.`, ...exit, proceeds: paidLocal, capitalGainsTax: cgt.taxLocal };
}

/* Weak9-D: a closure card was a one-choice notice even when the
   salvage left a collections debt on the books. The genuine decision
   is paying that debt: the first collections instalment, or the whole
   shortfall at once. The loan is re-resolved by name and closure
   month at lock and effect time, so the card never charges a debt
   that is already settled; with no shortfall both payments lock with
   the reason said. Shared by both closure paths (here and growth). */
export function closedBusinessPayChoices(S, name, year, month) {
  const findLoan = (st) => (st.money.loans || []).find(l => l.purpose === 'business_exit'
    && l.label === `Business exit shortfall: ${name} (closed ${year})`
    && Number(l.closedYear) === Number(year) && Number(l.closedMonth) === Number(month)
    && Number(l.balance) > 0) || null;
  const loan = findLoan(S);
  const payChoice = (which) => {
    const amount = loan ? Math.min(Math.round(loan.balance), which === 'full' ? Math.round(loan.balance) : Math.max(1, Math.round(loan.monthlyPayment) || 1)) : 0;
    return {
      label: amount > 0
        ? (which === 'full'
          ? `Pay the collections debt in full · ${formatMoney(amount, S.country)}`
          : `Pay the first collections instalment · ${formatMoney(amount, S.country)}`)
        : (which === 'full' ? 'Pay the collections debt in full' : 'Pay the first collections instalment'),
      available: (st) => {
        const now = findLoan(st);
        if (!now) return false;
        const amt = Math.min(Math.round(now.balance), which === 'full' ? Math.round(now.balance) : Math.max(1, Math.round(now.monthlyPayment) || 1));
        return amt > 0 && (Number(st.money.cash) || 0) >= amt;
      },
      lockReason: (st) => {
        const now = findLoan(st);
        if (!now) return `No collections debt stands from ${name}: the money from selling parts covered its unpaid bills.`;
        const amt = Math.min(Math.round(now.balance), which === 'full' ? Math.round(now.balance) : Math.max(1, Math.round(now.monthlyPayment) || 1));
        return `That payment is ${formatMoney(amt, st.country)} and you hold ${formatMoney(Math.max(0, Math.round(Number(st.money.cash) || 0)), st.country)} in cash.`;
      },
      effect: (st) => {
        const now = findLoan(st);
        if (!now) return;
        const amt = Math.min(Math.round(now.balance), which === 'full' ? Math.round(now.balance) : Math.max(1, Math.round(now.monthlyPayment) || 1));
        if (!(amt > 0) || (Number(st.money.cash) || 0) < amt) return;
        walletMove(st, -amt, `Collections payment, ${name} (closed)`, 'business');
        now.balance = Math.max(0, Math.round(now.balance) - amt);
        now.missedMonths = 0;
        if (now.balance <= 0) { st.money.loans = st.money.loans.filter(l => l !== now); closeCollectionsDebt(st, now, { journal: false }); }
        recordJournal(st, now.balance > 0
          ? `You paid ${formatMoney(amt, st.country)} toward the collections debt from ${name}. ${formatMoney(now.balance, st.country)} is still owed.`
          : `You paid the collections debt from ${name} in full: ${formatMoney(amt, st.country)}. Nothing from that closure is owed now.`, 'money');
      },
    };
  };
  return [payChoice('instalment'), payChoice('full')];
}

/* Close a business (failure, or a forced closure). Salvage = half the
   capital invested. Staff are fired through W2's fireAllStaff — they
   lose their jobs. With viaSettlement the salvage is RETURNED, not
   moved: the settlement posts it through its own net (projection
   accounting must not move cash twice). */
export function closeBusiness(S, biz, reason, opts = {}) {
  ensureExtendedState(S);
  migrateBusinesses(S);
  const target = typeof biz === 'object' ? biz : (S.career.businesses || []).find(b => b.id === biz);
  if (!target || !(S.career.businesses||[]).includes(target)) return { ok: false, msg: 'No such owned business.', salvage: 0 };
  if(!opts.viaSettlement&&(S.companyEstateReviews||[]).some(r=>r.companyId===target.id&&r.dispute==='open'))return{ok:false,msg:'Resolve the estate dispute in Finance before closing.',salvage:0};
  /* v2.17 W2 — the W5 contract: ANY closure marks the record dead
     with a plain-words cause (this is the miss-3 settlement path too
     — the record is removed from the portfolio below, but the flags
     and the journal line stay on the object, so fate can read them). */
  if(!opts.viaSettlement&&(target.growth?.locations||[]).some(l=>l.site))return{ok:false,msg:'Merge separate site records before voluntary closure.',salvage:0};if(opts.viaSettlement){for(const l of target.growth?.locations||[]){if(!l.site)continue;equipmentLeaseClose(l.site,monthIndex(S.year, S.month, { defaultMonth: 0 }));target.debtLocal=(target.debtLocal||0)+(l.site.debtLocal||0);l.site.debtLocal=0;target.staff.push(...l.site.staff);if(l.site.manager)target.staff.push({...l.site.manager.employee,wageLocal:l.site.manager.wage});target.retainedCash=(target.retainedCash||0)+((l.site.enterprise||l.site.tech).reserve||0);l.site.dead=true;}target.siteClosureArchive=structuredClone(target.growth?.locations?.filter(l=>l.site)||[]);}if(!opts.viaSettlement&&(target.familyCoOwners||[]).length)return{ok:false,msg:'Resolve family stakes before voluntary closure. Buy back shares in Money.',salvage:0};
  if(!opts.viaSettlement&&(target.contracts?.orders||[]).some(o=>['backlog','working','late'].includes(o.status)))return{ok:false,msg:'Deliver or cancel customer contracts before closing.',salvage:0};
  for(const order of target.contracts?.orders||[]){if(!['backlog','working','late'].includes(order.status))continue;order.refunded=order.escrow;order.escrow=0;order.status='canceled_closure';target.debtLocal=(target.debtLocal||0)+order.penalty;}
  equipmentLeaseClose(target,monthIndex(S.year, S.month, { defaultMonth: 0 }));
  target.dead = true;
  target.deathCause = reason;
  target.deadYear = S.year;
  target.deadMonth = S.month;
  const salvage = businessSalvage(target);
  const exit = settleBusinessExitDebt(S, target, salvage,businessSalvage({...target,equityOwned:100}));
  const staffCount = (target.staff || []).length;
  let severancePaid = 0;
  let severanceUnpaid = 0;
  try {
    const fired = fireAllStaff(S, target, reason);
    severancePaid = Math.max(0, (fired?.totalSeverance || 0) - (fired?.unpaid || 0));
    severanceUnpaid = fired?.unpaid || 0;
  } catch (_) {
    target.staff = [];
  }
  target.staff = target.staff || [];
  S.career.businesses = (S.career.businesses || []).filter(b => b.id !== target.id);
  syncBusinessMirror(S);
  if (!opts.viaSettlement && exit.proceeds > 0) {
    walletMove(S, exit.proceeds, `Money from selling parts sale, ${target.name} (${reason})`, 'business');
  }
  recordJournal(S, `${target.name} closed (${reason}). Sold off for ${formatMoney(Math.round(convertCurrency(salvage, target.figuresCurrency || target.country || S.country, S.country, S.year)), S.country)} in money from selling parts; ${exit.debtPaid > 0 ? `${formatMoney(exit.debtPaid, S.country)} went to its unpaid bills, ` : ''}${formatMoney(exit.proceeds, S.country)} returned to you.${staffCount > 0 ? ` ${staffCount} employee${staffCount > 1 ? 's' : ''} lost their jobs.` : ''}`, 'money');
  /* quietScene (v2.11 merge): the relocation decision scene already
     tells the player the business closed — queueing the engine's
     "Has Closed" scene too would say it twice. The journal above
     still records it. The settlement's miss-3 close keeps the scene. */
  if (!opts.quietScene) {
    const [instalmentChoice, fullChoice] = closedBusinessPayChoices(S, target.name, S.year, S.month);
    queueScene(S, {
      key: `biz_closed_${target.id}_${S.year}_${S.month}`,
      category: 'money',
      title: `${target.name} Has Closed`,
      text: `${target.name} could not keep paying its bills and has closed (${reason}). The money from selling parts sale returned ${formatMoney(exit.proceeds, S.country)} after unpaid bills; ${formatMoney(exit.shortfall, S.country)} remains owed in collections.${staffCount > 0 ? ` ${staffCount} employee${staffCount > 1 ? 's' : ''} lost their jobs.` : ''}`,
      choices: [
        { label: 'Understood', dismiss: true },
        { label: instalmentChoice.label, available: instalmentChoice.available, lockReason: instalmentChoice.lockReason, effect: instalmentChoice.effect },
        { label: fullChoice.label, available: fullChoice.available, lockReason: fullChoice.lockReason, effect: fullChoice.effect },
      ]
    });
  }
  return { ok: true, msg: `${target.name} closed, money from selling parts ${formatMoney(salvage, S.country)}.`, salvage: exit.proceeds, grossSalvage: salvage, debtPaid: exit.debtPaid, shortfall: exit.shortfall, staffCount, severancePaid, severanceUnpaid };
}

/* Switch full-time <-> part-time. Going full-time while employed
   never resigns the job silently (v2.20 I1): it is refused in plain
   words, with both alternatives named — the player resigns first on
   the Career tab, or hires a manager. */
export function setBusinessMode(S, bizRef, mode, opts = {}) {
  ensureExtendedState(S);
  const biz = resolveBusiness(S, bizRef);
  if (!biz) return { ok: false, msg: 'No active business.' };
  /* v2.20 I1 — a branch has no mode of its own: it runs on the
     parent's hours, so switching it would silently do nothing the
     player can see. Refused, with the parent named. */
  if (biz.isBranch) {
    const parent = (S.career.businesses || []).find(b => b && b.id === biz.parentBusinessId);
    return { ok: false, msg: `A branch runs on the same hours as its parent. Change the mode on ${parent ? parent.name : 'the parent business'} instead.` };
  }
  const next = mode === 'full_time' ? 'full_time' : 'part_time';
  if (biz.mode === next) return { ok: false, msg: `${biz.name} is already ${next === 'full_time' ? 'full-time' : 'part-time'}.` };
  /* A manager-run business needs none of your hours, so going
     full-time under a manager does not make you leave your job. */
  if (!biz.manager && next === 'full_time' && S.career.employed && S.career.job) {
    const employer = S.career.job.employer || 'your employer';
    return { ok: false, msg: `Going full-time on ${biz.name} yourself means leaving your job at ${employer}. Either hire a manager to run it and keep your job, or resign from ${employer} first and then switch.` };
  }
  biz.mode = next;
  if (biz.ownerManaged && !biz.manager) {
    biz.ownerHoursPerWeek = next === 'full_time' ? BUSINESS_FULL_TIME_HOURS : BUSINESS_PART_TIME_HOURS;
  }
  recordJournal(S, `${biz.name} is now run ${next === 'full_time' ? 'full-time (about 40 hours a week)' : 'part-time (18 hours a week, money taken in ×0.6)'}.`, 'career');
  if (!biz.manager && !businessIsManaged(S, biz)) {
    recordJournal(S, `${biz.name} has nobody with hours to run it at this size. You have no free hours left for it. It will sit unmanaged until you hire a manager or free up time.`, 'money');
  }
  return { ok: true, msg: `${biz.name} is now ${next === 'full_time' ? 'full-time' : 'part-time'}.`, biz };
}

/* ------------------------------------------------------------------ *
   Tax on profit: the country's OWN income-tax brackets, annualised
   (profit x 12 -> annual tax -> /12) — computeMonthlyNetPay is the one
   bracket function; only its incomeTax line is taken (no social
   security on business profit). Labelled honestly.
   ------------------------------------------------------------------ */
export function computeBusinessTax(S, profit, countryId = null, bookCurrency = null) {
  /* v556 — TAX FOLLOWS THE BUSINESS'S OWN COUNTRY. It read S.country, the player's, so a Manchester shop paid Egypt's
     brackets and its own line said so. The brackets, the label and the citizenship test all use the country the
     business trades in. */
  const cId = countryId || S.country;
  const book = bookCurrency || cId;
  const cObj = getCountry(cId);
  const p = Math.max(0, Math.round(profit || 0));
  if (p <= 0) return { tax: 0, label: `Business tax (${cObj.name} income-tax brackets on profit), no profit, no tax` };
  const isCit = S.legal.citizenships.includes(cId) || (cId === S.country && S.legal.residency.kind === 'permanent_resident');
  /* The P&L of a business abroad is kept in the owner's book currency, so the profit is converted into the trading
     country's money before its brackets are applied, and the tax is converted back to the book the month is kept in. */
  const inLocal = book === cId ? p : convertCurrency(p, book, cId, S.year);
  /* Sole-trade profit stacks on the owner's other income: bands and the personal exemption are not restarted per shop, so a 51-73k wage/profit label cannot read tax 0 beside a salary. */
  const otherLocal=Math.round((Number(S.career?.job?.monthlyGross)||0)
    +(S.career?.businesses||[]).filter(b=>b&&!b.dead&&b.lastPL&&b.lastPL.profit>0).reduce((n,b)=>n+convertCurrency(b.lastPL.profit,b.figuresCurrency||b.country||cId,cId,S.year),0));
  const payTotal = computeMonthlyNetPay(inLocal+otherLocal, cId, S.year, isCit, null, { profitTax: true });
  const payOther = otherLocal>0?computeMonthlyNetPay(otherLocal, cId, S.year, isCit, null, { profitTax: true }):{incomeTax:0};
  const pay={incomeTax:Math.max(0,(payTotal.incomeTax||0)-(payOther.incomeTax||0))}; /* v651: profit tax is not a wage; it stays outside the Egypt 1994-2004 wage schedule */
  /* v674i - THE PLAYER'S SHOP IS A SOLE TRADE, NOT A COMPANY. He is one person trading in his own name: the game has no registration
     step and no separate legal entity behind his shops, so the profit takes the progressive personal bands and the personal exemption,
     with no social insurance (insurance is charged on wages). A registered company would instead pay the flat 22.5% corporate rate, and
     egyptCorporateProfitTaxAnnual still holds that schedule for the day the game models one; nothing the player owns today is a
     company. The band tops for years before 2026 are the 2026 figures multiplied by wageFactor, which is this game's device and not the
     statute, and the printed line says so. */
  const taxLocal = Math.round(pay.incomeTax || 0);
  const tax = book === cId ? taxLocal : Math.round(convertCurrency(taxLocal, cId, book, S.year));
  const bandsLabel = `Profit tax (${cObj.name} personal bands, stacked on your other income)`;
  if (tax <= 0) {
    return { tax: 0, label: `${bandsLabel}, no tax was due on this month's profit` };
  }
  return { tax, label: cId === 'egy' ? `${bandsLabel}. Band tops are adjusted for the era.` : bandsLabel };
}

/* ------------------------------------------------------------------ *
   Monthly P&L. monthlyCost is OTHER costs only; wages come from staff,
   rent from premises. Volatility swings revenue; the repeat rate,
   staff quality and financial IQ edge it; morale (W2), premises
   condition (W3), remote
   management (W4), home/part-time rules and temporary op buffs all
   multiply revenue or costs. Buffs are temporary — never a permanent
   ratchet. v2.14 §1: a manager's wage is charged as its own cost line
   (pl.manager), and an unmanaged business's revenue is cut by its
   unmanaged-months multiplier (read-only here; the monthly tick owns
   the counter). The result is stored on the business (lastPL + history)
   so the card can show it without re-rolling the month.
   ------------------------------------------------------------------ */
/* v578 - THE RATE THE NEXT ORDER IS PRICED AT IS THE TRADE THE SHOP CAN SERVE, NOT THE MONTH THE SHELF ALLOWED. The item
   record holds what sold, and what sold is capped by what was on the shelf. Priced off that, a shop that ran short orders a
   smaller shelf, sells less again, and the shortage compounds every month however well it is run. The trade it could serve
   is the lower of the people the door brought and the items the staff can hand over; the order keeps the mix the month sold,
   scaled to that trade. */
/* v784 - WHAT THE SHELF DID THIS MONTH, AS FACTS THE SCREEN CAN SAY. A catalogue shop that loses trade to an empty shelf looks
   broken, and the shop has already restocked itself out of its own money for the month after; nothing on the month said so.
   Parent ruling, 6 Dec 2026: expose three facts and one number, and say which of two things happened. NO money moves and
   nothing is read back by the month: these are read off the settled month and the shelf it left.
     shelfShortAtStart   did the shelf run short, so the month sold less than the street wanted (limit 'stock')
     shelfStartUnits     units on the shelf when the month opened (sum of the items' shelfBefore)
     unitsLostToShelf    items the street wanted that the shelf could not give (0 unless the limit was the shelf)
     restockOutcome      'none_needed' | 'restocked_in_full' | 'restocked_in_part' | 'not_affordable' | 'no_order_placed' | 'not_run'
                         in_full = the shop paid for everything its order needed out of its own money; in_part = it paid for some;
                         not_affordable = its own money bought none of it, a real problem; no_order_placed = the shelf ran short and
                         the shop placed no order at all (it had sold nothing to size one from), a real problem; not_run = a move month
     restockUnits, restockCost, restockNeedCost   what it bought, what that cost, what the whole order would have cost (local currency)
     shopOwnMoney        what the shop could pay from after the order (capital plus kept earnings), never his household cash
     nextMonthShelfUnits the units on the shelf now
     nextMonthShelfFill  0..1, the share of this month's trade (at the rate the shop could serve) the shelf now covers: one number
   Units are ITEMS, in the chain's own sense. */
export function shelfMonthFactsV784(S, biz, pl) {
  if (!biz || !pl || !settlesFromCatalog(biz.typeId) || !Array.isArray(pl.items)) return null;
  const ch = pl.chain || {};
  const startUnits = pl.items.reduce((n, i) => n + (Number(i.shelfBefore) || 0), 0);
  const shortAtStart = ch.limit === 'stock';
  const so = pl.stockOrder || null;
  /* a shop whose own money bought none of its order gets what the MONTH kept spent on stock instead (buyShelfFromMonth, which
     writes a record with no `need`): that is a part-restock paid from the month's profit, not 'nothing needed' */
  const needKnown = !!so && so.need != null;
  const need = so ? Math.max(0, Math.round(Number(needKnown ? so.need : so.cost) || 0)) : 0;
  const cost = so ? Math.max(0, Math.round(Number(so.cost) || 0)) : 0;
  const key = businessMonthIndex(S);
  const moveMonth = Number(biz.premises && biz.premises.moveMonthIdx != null ? biz.premises.moveMonthIdx : biz.moveMonthIdx) === key;
  let outcome;
  if (moveMonth) outcome = 'not_run';
  else if (!so || !(need > 0)) outcome = 'none_needed';
  else if (so && !needKnown && cost > 0) outcome = 'restocked_in_part';
  else if (cost >= need) outcome = 'restocked_in_full';
  else if (cost > 0) outcome = 'restocked_in_part';
  else outcome = 'not_affordable';
  const rate = restockRateItems({ items: pl.items, chain: ch }, biz);
  let want = 0, cover = 0;
  for (const it of rate) {
    const w = Math.max(0, Number(it.units) || 0);
    want += w; cover += Math.min(w, Math.max(0, Number((biz.shelf || {})[it.id]) || 0));
  }
  const shelfUnits = Object.values(biz.shelf || {}).reduce((n, v) => n + (Number(v) || 0), 0);
  /* a month that sold nothing has no rate to size an order from, and the street's own want stands in for it: an empty shelf
     must not read as 'nothing needed' just because nothing was sold */
  let nextFill = want > 0 ? Math.min(1, cover / want) : null;
  if (want <= 0 && Number(ch.wantedUnits) > 0) nextFill = Math.min(1, shelfUnits / Number(ch.wantedUnits));
  let needNow = null;
  if (outcome === 'none_needed' && shortAtStart && nextFill !== null && nextFill < 1) {
    /* the month records no order when its own money bought none of it (pl.stockOrder is written only for units > 0), so the
       need is read again off the shelf it left: money still needed means the shop could not pay, not that it forgot */
    const q = shopRestockQuote(S, biz, undefined, rate);
    if (q && q.ok && q.cost > 0) { outcome = 'not_affordable'; needNow = Math.round(q.cost); }
    else outcome = 'no_order_placed';
  }
  return {
    shelfShortAtStart: shortAtStart,
    shelfStartUnits: Math.round(startUnits),
    unitsLostToShelf: shortAtStart ? Math.round(Number(ch.lostUnits) || 0) : 0,
    restockOutcome: outcome,
    restockUnits: so ? Math.round(Number(so.units) || 0) : 0,
    restockCost: cost,
    restockNeedCost: needKnown ? need : needNow,
    restockPaidFromMonth: so ? Math.max(0, Math.round(Number(so.paidFromMonth) || 0)) : 0,
    shopOwnMoney: Math.max(0, Math.round((Number(biz.capitalInvested) || 0) + (Number(biz.retainedEarnings) || 0))),
    nextMonthShelfUnits: Math.round(shelfUnits),
    nextMonthShelfFill: nextFill === null ? null : Math.round(nextFill * 1000) / 1000,
    unit: 'items'
  };
}

function restockRateItems(cat, biz) {
  const items = Array.isArray(cat && cat.items) ? cat.items : [];
  const ch = (cat && cat.chain) || {};
  const sold = Math.max(0, Math.round(Number(ch.unitsMonth) || 0));
  const wanted = Math.max(0, Number(ch.wantedUnits) || 0);
  const service = Number.isFinite(Number(ch.serviceUnits)) ? Math.max(0, Number(ch.serviceUnits)) : wanted;
  const serve = Math.max(0, Math.round(Math.min(wanted > 0 ? wanted : service, service > 0 ? service : wanted)));
  /* v785 - A SHELF THAT RAN DRY SOLD NOTHING, AND AN ORDER SIZED FROM WHAT SOLD IS AN ORDER FOR NOTHING. Parent ruling, 6 Dec
     2026: when the month sold nothing and the street wanted trade, the order is sized from what the street wanted, spread over
     the menu by the catalogue's own baseline mix, so a shop with money, a street outside and an empty shelf restocks instead
     of staying dry until the player orders by hand. Only the month that sold NOTHING takes this path: any month that sold
     something sizes from what sold, exactly as before. */
  if (!(sold > 0)) {
    if (!(serve > 0) || !biz) return items;
    try {
      const vc = getVentureCatalog(catalogVentureId(biz.typeId));
      const lines = (vc && Array.isArray(vc.items)) ? vc.items : [];
      const totalBase = lines.reduce((n, l) => n + Math.max(0, Number(l.baselineUnitsPerMonth) || 0), 0);
      if (!(totalBase > 0)) return items;
      const byId = new Map(items.map(it => [it.id, it]));
      return lines.map(l => ({ ...(byId.get(l.id) || { id: l.id }), id: l.id, units: Math.round(serve * Math.max(0, Number(l.baselineUnitsPerMonth) || 0) / totalBase) }));
    } catch (_) { return items; }
  }
  if (!(serve > sold)) return items;
  const k = serve / sold;
  return items.map(it => ({ ...it, units: Math.round((Number(it.units) || 0) * k) }));
}

/* v677 - WHICH LIMIT IS BINDING, IN THE STATE AND IN A SENTENCE. The chain already works out whether the street or the
   counter stopped the month, but the answer lived only as a word on the month's own record and nothing said it in words a
   player could read BEFORE spending wages. A hire into a shop that already serves everything its street brings costs money
   and sells nothing, and that has to be readable before the hire rather than after a month of losses. 'people' means the
   street binds (the shop serves all that walks past), 'service' means the counter does (more trade outside than the floor
   can hand over), 'stock' means the shelf ran out, 'staff' means a post needed hours it did not have. v486: 'staff' had no
   wording, so the busiest shortage a shop can have printed an empty sentence, and a month with any other limit word (a
   shop that moved premises writes 'moved') printed nothing either. Every limit now has words, and an unrecognised one
   falls back to a sentence that says so instead of to nothing. */
const DOOR_LIMIT_WORDS = {
  people: 'The street is the limit: this shop serves everything that walks past it, so another person on the floor would add wages and not customers.',
  service: 'The counter is the limit: more trade walks past than the people on the floor can serve, so another person on the floor would sell more.',
  stock: 'The shelf is the limit: the shop ran out of what it sells before the month was over.',
  staff: 'The team is the limit: a post needed more hours than the staff gave it, so the shop could not serve the trade it had. Hire for that post on the Team tab.'
};
const DOOR_LIMIT_FALLBACK = 'This month did not record which of the street, the counter, the shelf or the team limited it.';
/* v807 - A SHOP WITH NOBODY ON THE FLOOR IS NOT A SHOP ONE POST SHORT. 'staff' is chainLimit's word for a month whose hands
   were zero, and its sentence offered the player a hire "for that post" - but a shop with no roster, no manager and no owner
   hours has no post and no team: it has nobody serving, and the way out is the counter card, not a role on the Team tab. His
   Edinburgh shop reads this today: 0 units, limit "staff", 750 a month of rent and overhead, and a sentence about hiring for a
   post that does not exist. The caller passes the business when it has one; a caller with only the chain keeps the old words. */
export function doorLimitLine(chain, biz = null) {
  const limit = chain && chain.limit ? String(chain.limit) : '';
  if (limit === 'staff' && biz) {
    let serves = true;
    try { serves = !!biz.manager || counterRolesFor(biz).length > 0 || biz.ownerAtCounterV690 === true; } catch (_) { serves = true; }
    if (!serves) return { limit, sentence: 'Nobody is on the floor: there is no team, no manager and no owner hours at this shop, so it serves no customer while it pays its rent. Put somebody behind the counter or close it.' };
  }
  return { limit: limit || 'not recorded', sentence: DOOR_LIMIT_WORDS[limit] || DOOR_LIMIT_FALLBACK };
}

export function computeBusinessMonth(S, biz, opts = {}) {
  ensureExtendedState(S);
  normalizeBusiness(S, biz);
  /* v605 - a unit held for this month because the month it was signed in had already settled takes effect here, before the
     rent is read, so the month that pays the rent is the month that shows the unit. */
  try { applyPendingPremises(S, biz); } catch (e) {}
  const now = businessMonthIndex(S);
  const staff = ensureStaffArray(S,biz);
  /* v568 - THE MANAGER IS PAID ONCE. The roster carries the manager as a staff row, and pl.manager used to add his wage on
     top of a roster sum that already held it, so the shop paid Hassan Badawy twice: 5,656 of wages with his 940 inside it,
     then 940 again as the manager line. The roster row is his pay; he is taken out of the wages sum and charged once, as
     the manager, so the three payroll lines add up to the payroll and the payroll is what leaves the till. */
  const rosterManagerRow = staff.find(st => String(st.role || '').toLowerCase() === 'manager') || null;
  /* v222 - PART-TIME MEANS THE SHOP OPENS FEWER HOURS: the owner works BUSINESS_PART_TIME_HOURS of BUSINESS_FULL_TIME_HOURS, takings run
     at BUSINESS_PART_TIME_REV_MULT, and the team's paid hours fall with the owner's, so the roster's wages and its benefits are the
     full-time bill x the hours ratio. Applied here, where the card's Wages and Benefits rows and the month's costs all read them. */
  const ptWage = partTimeWageFactor(biz);
  const staffWages = Math.round(ptWage * staff.reduce((sum,st)=>sum+(rosterManagerRow && st === rosterManagerRow ? 0 : (Number(st.wageLocal)||0)),0));
  const benefits = Math.round(ptWage * benefitsCost(biz));
  const wages=staffWages+benefits;
  const rent = Number(biz.premises?.monthlyRentLocal) || 0;
  const otherBase = Number(biz.monthlyCost) || 0;

  let revMult = 1;
  /* GAME DESIGN: the part-time cut is the owner's 18 hours a week. With a manager running the business the owner's hours are not what limits trade, so the cut does not apply (the manager's wage is already charged). */
  /* v806 - THE PART-TIME CUT HAS NO SUBJECT ONCE SOMEBODY IS WORKING THE FLOOR. v222 cut a part-time shop's takings to 60 per cent
     because the owner's 18 hours are the shop's hours; the rule asked whether the OWNER runs it part-time and never asked whether
     anybody else is behind the counter. So a part-time shop that hired a person paid that person's wage and kept the 40 per cent
     cut for hours nobody was working - the shop paying twice for one absence. Measured on 8356ffc5, Egypt 1998, a 45 m2 roastery
     with its team cleared: owner behind the counter (mode flips to full time) took 4,451 units and 10,836; one employee on the
     floor took 3,220 units and 7,920 for a wage of 446, and the door read demandMult 0.738 against the owner month's 1.211 -
     that 0.61 is this 0.6. The test is the counter's own rule, counterRolesFor (businessCatalog.js:348), which is the same rule
     catalogMonth uses to decide whose minutes serve the counter: a cleaner on the payroll is not a person serving, and a second
     copy of "is anybody on the floor" is how the alias class of fault happens. Parent's ruling, 6 Dec 2026. */
  const someoneServes = !!biz.manager || counterRolesFor(biz).length > 0;
  const partTimeOwnerRun = biz.mode === 'part_time' && !someoneServes;
  if (partTimeOwnerRun) revMult *= BUSINESS_PART_TIME_REV_MULT;
  if (biz.premises?.kind === 'home') revMult *= BUSINESS_HOME_REV_MULT;
  if (biz.remote) revMult *= 0.7;
  const cond = Number(biz.premises?.conditionPct ?? 90);
  if (cond < 40) revMult *= 0.7;
  else if (cond < 60) revMult *= 0.85;
  if (staff.length > 0) {
    /* Morale affects revenue through W2's one curve (piecewise linear
       through (20, 0.70) (40, 0.85) (70, 1.00) (90, 1.10); no staff ->
       1.00, owner-run). Never a second morale rule here. */
    revMult *= teamMoraleFactor(biz);
  }
  if (now <= (biz.buffs?.rdUntil || 0)) revMult *= 1.14;
  /* Weak10-B: positioning is read from its one owner. A catalogue shop
     takes the revenue side as wanted units in catalogMonth, so it is
     kept out of revMult here — feeding both would count the 9% twice
     through the demand index. A non-catalogue month has no door chain,
     so the multiplier lands on its takings directly, as before. */
  const positioning = pricingPositioningFor(biz);
  if (positioning && !settlesFromCatalog(biz.typeId)) revMult *= positioning.revMult;
  /* v2.14 §1 — unmanaged: nobody runs it, so revenue slides with each
     unmanaged month (businessCapacity.js owns the counter; this read is
     read-only — the monthly tick advances it). Managed again and the
     multiplier is 1: never a permanent cut to biz.monthlyRev. */
  /* v560 - a catalogue shop takes this penalty on the people through its door instead (businessMonthly.js), because
     a multiplier on its takings line is recomputed away by its item lines. */
  if (!businessIsManaged(S, biz) && !opts.unmanagedInDemand) revMult *= unmanagedRevenueMult(biz);

  let costMult = 1;
  if (partTimeOwnerRun) costMult *= BUSINESS_PART_TIME_COST_MULT;
  if (now <= (biz.buffs?.bonusUntil || 0)) costMult *= 0.95;
  if (positioning) costMult *= positioning.costMult;

  /* Remote management (W4): a kept-after-relocation business pays a
     local manager's wage. W4 records biz.remoteManagerWageLocal; until
     then the estimate is 70% of the local mid monthly salary. A hired
     manager REPLACES that figure (v2.14 §2 remote alignment): the
     manager's own wage is charged below instead — never both. */
  const remoteCost = biz.remote && !biz.manager
    ? Math.round(biz.remoteManagerWageLocal || eraSalary(getCountry(S.country).annualSalaryTiers2026.mid / 12, S.country, S.year) * 0.7)
    : 0;

  /* v2.14 §1 — a manager costs their salary, charged here as its own
     P&L line (pl.manager, inside pl.costs), so the settlement posts it
     like any other wage. MERGE NOTE: Worker 2's applyManagerEffects
     returns costDelta = wage + growth reinvestment. When the
     coordinator wires it in, fold in ONLY its revenueMult /
     moraleDelta / reinvestment part — adding costDelta on top of
     pl.manager would charge the salary twice. */
  const managerWage = rosterManagerRow
    ? Math.max(0, Math.round(Number(rosterManagerRow.wageLocal) || 0))
    : (biz.manager ? Math.max(0, Math.round(Number(biz.manager.wage) || 0)) : 0);
  /* Weak-area slice A: the employer's payroll on-costs on the roster and the manager together, one line.
     The owner's own hours are not waged, so they carry no on-cost; a shop with nobody hired pays none. */
  const employerCosts = biz.employerCostsV1 === true
    ? employerOnCost(biz.country || S.country, S.year, staffWages + managerWage)
    : 0;

  const iqEdge = ((S.skills?.financialIq || 45) - 45) * 0.0025;
  /* v2.17: the revenue effect of the deleted score is the repeat rate
     and staff quality — customers who come back, and a team good
     enough to keep them. Repeat rate 0..1 maps to −0.20..+0.20;
     average skill maps to −0.10..+0.10 (no staff: 0). */
  const repeatEffect = ((Number(biz.repeatRate ?? 0.5)) - 0.5) * 0.4;
  const avgSkill = staff.length
    ? staff.reduce((s, st) => s + (Number(st.skill) || 0), 0) / staff.length
    : null;
  const staffQualityEffect = avgSkill === null ? 0 : (avgSkill - 50) * 0.002;
  /* v573 - THE FIRST MONTH HAS NO LUCK. A shop that has not traded yet should not get a quarter either way on the number
     the launch card quoted him: the first settled month runs at the middle of the wave, and the swing starts with the
     second month, once he has a month of his own to compare it to. */
  const firstSettledMonth = !biz.lastPL && !(Array.isArray(biz.history) && biz.history.length);
  /* v575 - THE WAVE IS THE STREET'S OWN SWING, AND IT IS A FIFTH AT MOST. It exists so a month is not a photocopy of the last
     one: trade moves for reasons the owner cannot control, which is what makes a bad month a thing to read rather than a
     thing to expect. It was 1 ± 0.25 of luck on top of ±0.2 from repeat customers, ±0.1 from staff skill and the owner's
     financial sense, clamped as wide as 0.5 to 1.6 - so one month could halve and the next could double on the same shop,
     which is not how a shop trades and makes every month unreadable. The whole swing now stays inside 0.8 to 1.2: a fifth
     either way, which is what a real counter sees between a good month and a bad one. */
  /* v614 - AND THE SWING COMES OUT OF THE ONE STREAM THE WHOLE WORLD DRAWS FROM. That is deliberate: two identical shops in
     two lives must not trade identically. The consequence is worth knowing before anyone measures a table: a month's luck
     depends on how many draws the world made before it, so a shop settled on its own gets a luckier swing than the same
     shop inside a turn. Measure through the turn (advanceSingleTurn), never by settling a business by itself. */
  const wave = firstSettledMonth ? 1 : clamp(1 + (rand(S) - 0.5) * 2 * (biz.volatility ?? 0.25) + repeatEffect + staffQualityEffect + iqEdge, 0.8, 1.2);

  /* v557 - demand first, money second: the marketing and role money of the month is spent on getting people through the
     door, so it goes into the revenue base the chain reads before the items are priced. */
  const boost = opts.demandBoost || null;
  /* v614 - THE YEAR AND THE SKY ARE THE THIRD THING THAT MOVES THE DOOR, BESIDE THE SWING AND THE MONEY. Both are one
     multiplier on the people who walk past: the season is certain and named, the weather is rolled from its own deck so it
     never spends the shop's luck. Nothing is added to takings; the chain turns this into the rows the player already reads. */
  const variance = varianceFor(S, biz, opts.varianceOff);
  /* v615 - THE SHOP'S OWN MISHAPS RIDE IN ON THE SAME LEVERS. Sick hours cut the rota the counter is priced from, and a bad
     batch raises the shelf's spoilage rate; neither touches the takings line directly, which is the whole point of them. */
  const mishaps = opts.mishaps || null;
  const leversIn = { ...(opts.chainLevers || {}), ...(mishaps ? { staffOut: mishaps.staffOut, batchPoints: mishaps.batchPoints } : {}) };
  const demandBase = boost
    ? Math.max(0, biz.monthlyRev * wave * revMult * variance.mult * (Number(boost.mult) || 1) + (Number(boost.add) || 0))
    : biz.monthlyRev * wave * revMult * variance.mult;
  /* v558 - THE WAVE AND THE MONEY BOTH MOVE THE DOOR, NOT THE TAKINGS LINE. A shop's month swings because the street
     swings (the wave) and because a flyer or a good rota brings more of that street inside (the month's money, as a
     share of the takings it was priced against). Both are a demand multiplier on the chain's conversion, which stops
     at the top of the range a shopfront converts at; the item lines then make the takings. */
  /* The owner's 18 hours is a cut to the door as well: a catalogue shop's takings come from the chain, which reads demandMult and not revMult, so the cut was recomputed away and a part-time shop settled what a full-time one did. */
  /* v656 RULING (parent, 4 Dec 2026): on a shop launched from v656 the role and decision lift (boost.mult, boost.add) does NOT ride
     above the anchored door or its ceiling. ONE NAMED EXCEPTION: a signed big client (boost.contract, the standing-client multiplier)
     is paid-for demand, so it is a shock on top of the ceiling like the weather, bounded by what the shop can physically serve
     (its rota limit, serviceUnits). "No shop reads above its ceiling" holds for everything else. */
  /* The ceiling caps a LIFT, not a cut: an anchored shop's role/decision multiplier above 1 does not ride over its
   door (v656), but a multiplier below 1 is fewer people through that door and must land, or a bad month effect
   costs a catalogue shop nothing. Measured before: cafe revenueMult 0.6, 1 and 2.5 all settled 63,569. */
  const boostFactor = boost ? (Number(boost.mult) || 1) * (1 + (Number(boost.add) || 0) / Math.max(1, Number(biz.monthlyRev) || 1)) : 1;
  const demandMult = wave * variance.mult * (Number(opts.worldRevenueMult) || 1) * (partTimeOwnerRun ? BUSINESS_PART_TIME_REV_MULT : 1) * (boost ? (biz.demandAnchorV656 !== true ? boostFactor : (Number(boost.contract) || 1) * Math.min(1, boostFactor)) : 1);
  let revenue = Math.max(0, Math.round(demandBase));
  /* v687 - the month is the smaller of the door and what the floor can serve. Launch-gated like every change tonight: a
     business opened before this keeps the takings it has booked. */
  let floorCapacity = null;
  let turnedAway = 0;
  if (biz.floorCapacityV687 === true && !settlesFromCatalog(biz.typeId)) {
    /* v782 - the floor's ceiling and the crew's throughput are both caps now, and takings are the lower of them */
    const capacity = shopCapacityV782(S, biz);
    floorCapacity = capacity ? capacity.takings : floorServeCapacityLocal(S, biz);
    if (floorCapacity !== null && floorCapacity < revenue) { turnedAway = revenue - floorCapacity; revenue = Math.max(0, Math.round(floorCapacity)); }
  }
  /* v687 - WHAT THE FLOOR COULD NOT SERVE, THE SHOP DOES NOT BUY. The door and the costs were both scaled to the same modelled
     month at launch, so a floor that serves a third of its door was still paying goods and trade cost for all of it: a 45 m2
     greengrocer read 44,958 of takings against 56,127 of trade cost, a shop buying stock for customers it turned away. Every
     cost that was scaled to the door is scaled to what was actually served, by the share of the door the floor took. The door
     itself appears only as turnedAway. At the reference unit nothing is turned away, the share is 1, and every figure measured
     there is exactly what it was. */
  const servedShareV687 = turnedAway > 0 && (revenue + turnedAway) > 0 ? revenue / (revenue + turnedAway) : 1;
  /* v473: cafe and software studio settle from their product catalogue; every other venture keeps the line above. */
  migrateLegacyPrices(biz);
  /* v612 - a save that predates the stored shelf cost is valued once, at today's invoice, and marked */
  if (settlesFromCatalog(biz.typeId)) migrateShelfCosts(S, biz);
  /* v515: a cafe whose district is known cannot sell more than the district's cafe spend allows */
  const shopCeil = ((biz.figuresCurrency || biz.country || S.country) === 'egy') ? applyShopCeiling(S, biz, biz.monthlyRev * wave * revMult, S.year) : null;
  /* v656 - THE SHOP'S DOOR IS SIZED TO THE TRADE'S MEASURED TURNOVER PER FULL-TIME HEAD (ventureCatalog.js carries the
     figure, its source and its date). This is the level the district modulates around; a non-catalogue venture never reads it.
     v663 - AT THE TRADE'S REFERENCE ROTA, NOT THE PLAYER'S HEADCOUNT: the door is the shop's demand and the rota only caps
     what it can serve, so hiring a bigger team raises wages and not takings (ventureCatalog.referenceRotaFor). */
  /* v677 - THE DOOR OF A SHOP THAT WAS BUILT BEFORE THE ANCHOR. A shop opened since v656 was priced on the trade's turnover
     per full-time head and hired that trade's reference rota, so its door and its counter were built together. A shop that
     predates the anchor was never priced on a trade at all: its door was a census ward's residents times three, so a
     Manchester shop traded on Chorlton and an Edinburgh one on Broughton and two identical units booked months 3.5 times
     apart. The migration below puts those shops on the same anchor the launches use, once, silently.
     THE STREET TERM. The anchor is one national figure per head, so a door read from it alone is city-blind. The city's own
     shop rent against the United Kingdom median from the same index is the location term (propertyMarket.shopLocationTerm,
     which says in its own comment that it is a rent-per-metre proxy and not a trade measure). It does not move a shop whose
     counter binds first, which is most of them; what it does is give two cities two different ceilings for the day the
     counter is big enough to serve the street. A v656 launch keeps the national anchor it was priced on: the term is read
     only for a shop this migration converts. */
  const doorAnchoredV677 = biz.doorAnchoredV677 === true;
  const anchorBaseLocal = settlesFromCatalog(biz.typeId) && (biz.demandAnchorV656 === true || doorAnchoredV677)
    ? anchoredShopMonthlyDemand(biz.country || S.country, S.year, biz.typeId, biz.premises?.areaM2)
    : 0;
  const doorStreet = doorAnchoredV677 && anchorBaseLocal > 0
    ? shopLocationTerm(biz.city || biz.premises?.city, biz.country || S.country)
    : null;
  /* v817 - A TRADE WITH NO FRONTAGE IS ANCHORED TO ITS OWN ROW, WHICH IS THE ONLY FIGURE THAT SAYS WHAT IT IS WORTH. The anchor
     above is a footfall anchor and anchoredShopMonthlyDemand returns 0 for a trade with no door (v664: "no footfall, no anchor"),
     so a software studio's month read no anchor at all: its audience was the sum of its catalogue's item weights times reach
     times marketing, and its takings were those units at the items' own prices. Nothing in that sentence is the venture's row,
     which is why the studio settled 50,629 EGP a year in Egypt against a row that says 9,500 USD a month, at -252 per cent.
     A studio's row IS its market: the monthly revenue the trade is filed at, converted to the money being played, is what it is
     worth at reference. The levers still move the month around it (reach, marketing, price, and the supplier quality the month
     already applies), and the rota's service cap still sits on top. */
  /* ONLY A TRADE WITH NO DOOR READS ITS ROW THIS WAY, and that is the catalogue's own hasFrontage rule, not a second copy of it.
     Without the test this read a BOOKSTORE's row whenever the bookshop's footfall anchor came back empty, and the bookshop's
     month moved: v221-viability-calibration caught it (bookstore warns, and it settles profitable). */
  const rowAnchorLocal = (!hasFrontage(biz) && anchorBaseLocal <= 0) ? studioMonthlyDemandLocal(S, biz) : 0;
  const anchorMonthlyRevenue = doorStreet ? Math.round(anchorBaseLocal * doorStreet.term) : (anchorBaseLocal || rowAnchorLocal);
  seedShelfIfNeeded(S, biz, () => {
    /* the same month, priced on a copy with nothing on the shelf: the units it would sell tell the seed how big the
       shop's trade is now. The copy is thrown away. */
    const probe = JSON.parse(JSON.stringify(biz));
    probe.shelf = {};
    const ids = catalogItemIds(biz.typeId);
    if (!ids.length) return null;
    for (const id of ids) probe.shelf[id] = 1000000;
    const p = catalogMonth(probe, demandBase, usd => catalogPriceLocal(S, biz, usd), ownerHoursForBusiness(S, biz), demandMult, { ...leversIn, anchorMonthlyRevenue, rampShare: openingRampShare(S, biz), rivalShare: rivalLostShare(S, biz) }, { year: S.year, country: biz.country || S.country });
    if (!p || !Array.isArray(p.items)) return null;
    const out = {};
    for (const it of p.items) out[it.id] = Number(it.units) || 0;
    return out;
  });
  /* v567 - ONE SHELF, ONE MONTH. The month can be settled more than once on the player path (a preview run, then the
     real one). Feeding the second run the shelf the first run left behind sold the stock twice and emptied a seeded
     shop before the month was even shown. The shelf now goes back to where the month started, so every run of the same
     month lands on the same shelf. */
  const shelfMonthKey = (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
  if (biz.shelfMonthKey === shelfMonthKey && biz.shelfMonthStart) biz.shelf = Object.assign({}, biz.shelfMonthStart);
  else biz.shelfMonthStart = biz.shelf ? Object.assign({}, biz.shelf) : null;
  /* v578 - THE SHOP'S MONEY AT THE START OF THE MONTH, kept with the month like the shelf above it. The month is settled more
     than once on the player path, and the first settle credits the shop with the stock that left its shelf, so the second one
     read a shop richer than the first and bought a bigger order with a smaller household payment. The order is sized off the
     money the shop had when the month began, so every settle of the same month buys the same stock. */
  if (biz.stockCashMonthKey === shelfMonthKey && Number.isFinite(Number(biz.stockCashMonthStart))) { /* already taken this month */ }
  else { biz.stockCashMonthKey = shelfMonthKey; biz.stockCashMonthStart = shopOwnMoney(biz); }
  const cat = catalogMonth(biz, demandBase, usd => catalogPriceLocal(S, biz, usd), ownerHoursForBusiness(S, biz), demandMult, { ...leversIn, anchorMonthlyRevenue, rampShare: openingRampShare(S, biz), rivalShare: rivalLostShare(S, biz) }, { year: S.year, country: biz.country || S.country });
  /* v572 - THE SHELF MOVES WITH THE SHOP. A shop fitted out at a new address serves nobody that month, but it has not
     sold or spoiled what it paid for either: the settle had already eaten the stock before the item lines were zeroed,
     so the shelf came back empty and the month after the move traded from nothing. The move month now keeps the shelf it
     opened with, and nothing is seeded back in: the stock he bought is the stock he keeps. The staff and the manager are
     untouched already, because neither is read from the premises. */
  if (cat && Number(biz.premises?.moveMonthIdx ?? biz.moveMonthIdx) === shelfMonthKey) {
    /* v844 - THE SHOP TRADES THE DAYS IT IS OPEN. Parent ruling, 7 Dec 2026: a move shuts the shop for ten days on the same
       street and twenty on a different one, and the lost trade is the share of the month those days represent. This block
       used to zero the month outright: revenue, item lines, goods and the shelf all to nothing, so a 500 m2 and a 750 m2 move
       settled the same zero takings against a doubled rent and the shop closed in its first month at the bigger floor. Every
       figure below is scaled by the open share, the shelf is depleted by the units actually sold, and the chain keeps its own
       numbers so the card can say how many days it was shut. */
    const fitDays = Math.max(0, Math.min(30, Math.round(Number(biz.premises?.fitOutDays) || 20)));
    const keep = 1 - Math.min(1, fitDays / 30.4);
    const opening = biz.shelfMonthStart || biz.shelf || {};
    const after = cat.shelfAfter || {};
    const shelfKept = {};
    for (const id of Object.keys(opening)) {
      const o = Number(opening[id]) || 0;
      const a = Number(after[id]) || 0;
      shelfKept[id] = Math.max(0, Math.round(o - (o - a) * keep));
    }
    cat.shelfAfter = shelfKept;
    cat.spoilage = Math.round((Number(cat.spoilage) || 0) * keep);
    cat.cogs = Math.round((Number(cat.cogs) || 0) * keep);
    cat.revenue = Math.round((Number(cat.revenue) || 0) * keep);
    cat.moveLostTrade = true;
    cat.fitOutDays = fitDays;
    cat.fitOutShare = Number((1 - keep).toFixed(4));
    if (Array.isArray(cat.items)) for (const it of cat.items) {
      it.units = Math.round((Number(it.units) || 0) * keep);
      it.revenue = Math.round((Number(it.revenue) || 0) * keep);
      it.cogs = Math.round((Number(it.cogs) || 0) * keep);
    }
    if (cat.chain) cat.chain = Object.assign({}, cat.chain, { unitsMonth: Math.round((Number(cat.chain.unitsMonth) || 0) * keep), limit: 'moved', fitOutDays: fitDays });
  }  if (cat) revenue = cat.revenue;
  /* v840 - A DISCOUNTER PAYS ITS TRADE'S MARGIN FOR GOODS, NOT THE CATALOGUE'S ITEM COSTS. Parent ruling, 7 Dec 2026: goods
     to 82.5 per cent of takings. The retail catalogue's household items carry a 65.1 per cent goods share at list prices; BIM
     2024 files 17.5 per cent gross margin on TL 519,567m of sales. The line is set here, once, after the month's takings are
     known, so the shelf, the overheads and the card all read one goods figure. It reads the trade's own row, so no other
     trade's goods line moves, and it retires when the catalogue's own costs are re-sourced for Egypt. */
  const grossMarginRow = tradeGrossMarginV840(biz.typeId);
  if (cat && cat.cogs != null && grossMarginRow && revenue > 0) cat.cogs = Math.max(0, Math.round(revenue * (1 - grossMarginRow.margin)));
  /* v560 - A LICENSED TRADE NEEDS ITS LICENSED ROLE ON THE PAYROLL BEFORE IT TRADES. A clinic with no doctor takes no
     patients, a pharmacy with no pharmacist dispenses nothing, a law office with no lawyer takes no brief. The month is
     refused, not discounted, and the missing role is named on the business so a screen can say it in one line. The rule
     reads the trade's own requirement (staffingRequirement), so the next trade that needs a licensed role is covered
     without a special case for it. */
  const requiredRole = staffingRequirement(biz);
  const roleOnRoster = !!(requiredRole && (biz.staff || []).some(e => e && String(e.role || '') === requiredRole));
  const ownerQualified = !!(requiredRole && playerHoldsRole(S, requiredRole));
  const missingRole = requiredRole && !roleOnRoster && !ownerQualified ? requiredRole : null;
  if (missingRole) {
    revenue = 0;
    if (cat) { cat.revenue = 0; if (Array.isArray(cat.items)) for (const it of cat.items) { it.units = 0; it.revenue = 0; it.cogs = 0; } }
    biz.blockedRole = missingRole;
    /* which of the two is missing, so a screen says the true one: nobody on the payroll holds it, and he cannot do it himself */
    biz.blockedRoster = !roleOnRoster;
    biz.blockedOwnerQualified = ownerQualified;
  } else if (biz.blockedRole) { delete biz.blockedRole; delete biz.blockedRoster; delete biz.blockedOwnerQualified; }
  /* v566 - the shelf the month sold from and spoiled is written back, so next month starts with what is really left */
  if (cat && cat.shelfAfter) {
    /* v609 - what the shelf actually gave up, per item, so the month can put back the units it never sold (businessMonthly). */
    const before = biz.shelfMonthStart || {};
    const drawn = {};
    for (const k of new Set([...Object.keys(before), ...Object.keys(cat.shelfAfter)])) {
      drawn[k] = Math.max(0, Math.round((Number(before[k]) || 0) - (Number(cat.shelfAfter[k]) || 0)));
    }
    biz.shelfDrawnUnits = drawn;
    shelfSetUnits(S, biz, cat.shelfAfter); biz.shelfMonthKey = shelfMonthKey;
  }
  /* v574 - A SHOP BUYS ITS OWN STOCK, OUT OF ITS OWN MONEY, ONCE THE MONTH HAS TRADED. The month sells only what is on the
     shelf, and the only order path was the player buying days of cover by hand, so a shop he paid for emptied its opening
     stock and starved while it had money of its own. At the end of the month the shop now places its own standing order:
     enough to put thirty days of trade back on the shelf at the rate it has just sold. It pays from its own capital and
     what it has kept, never from his household cash. If its own money does not cover the order it buys what the money
     covers, and the warning below says how many days are left. The Products tab order buttons stay as an override: a hand
     order is added on top of this one, never overruled by it. */
  let stockOrder = null;
  const isMoveMonth = Number(biz.premises?.moveMonthIdx ?? biz.moveMonthIdx) === shelfMonthKey;
  /* v844 - A FITTED-OUT SHOP STILL RESTOCKS. The standing order was skipped on a move month because that month sold nothing;
     now it trades the days it is open, so skipping the order left the shelf short and the month after the move read limit
     "stock" on a floor it had just paid to stock. */
  if (cat && settlesFromCatalog(biz.typeId)) {
    try {
      /* v578 - the rate the order is priced at is the trade the shop could serve, not the month the shelf allowed it to sell */
      const rateItems = restockRateItems(cat, biz);
      const q = shopRestockQuote(S, biz, SHOP_STANDING_ORDER_DAYS, rateItems);
      if (q.ok) {
        const own = Math.max(0, Math.round(Number(biz.stockCashMonthStart))) || 0;
        let lines = q.lines.map(l => ({ ...l }));
        let cost = q.cost;
        let partial = false;
        if (cost > own) {
          const share = own > 0 ? own / cost : 0;
          lines = lines.map(l => { const units = Math.floor(l.units * share); return { ...l, units, cost: Math.round(units * l.unitCost) }; });
          cost = lines.reduce((n, l) => n + l.cost, 0);
          partial = cost < q.cost;
        }
        const units = lines.reduce((n, l) => n + l.units, 0);
        if (units > 0) {
          for (const l of lines) shelfAddStock(S, biz, l.id, l.units, l.unitCost);
          /* the money leaves the shop once for the month, however many times the month is computed */
          if (biz.stockOrderMonthKey !== shelfMonthKey) {
            biz.retainedEarnings = Math.round((Number(biz.retainedEarnings) || 0) - cost);
            biz.stockOrderMonthKey = shelfMonthKey;
          }
        }
        /* the order is kept even when the shop's own money bought none of it: what it still needs is what this month's kept
           is asked to pay for below */
        stockOrder = { units, cost, partial, need: q.cost, needUnits: q.units };
      }
    } catch (_) { stockOrder = null; }
  }
  /* v575/v578 - WHAT THE SHELF IS WORTH, AT WHAT IT COST. This was a running balance, and a balance that was never written
     when the shop opened started at zero and then had the month's goods taken out of it: his retail shop's opening stock cost
     16,574 and the figure carried -1,301 after one month, so stock he had paid for counted as less than nothing on his net
     worth. The shelf is the fact and the figure is read off it, after the month's sales, its spoilage and this month's order.
     It is written below, once the order and anything the month's kept paid for are on the shelf. */
  /* what left the shelf this month, at cost: the goods it sold and the stock that spoiled. The cash side of the month adds
     exactly these two back, so the shop's money moves by the month's kept and by nothing else. */
  const shelfDraw = cat ? { goods: Math.round(Number(cat.cogs) || 0), spoilage: Math.round(Number(cat.spoilage) || 0) } : null;
  /* v574 - WHEN THE SHELF STILL WILL NOT LAST THE WEEK, THE SHOP SAYS SO. The order above keeps thirty days on the shelf
     when the shop can pay for it; when its own money cannot, this is the line that tells him what is left and what it
     would cost to fix, before the month with nothing in it. A shop with money of its own never starves: it is the shop
     that has none left that runs dry, and then it dies of the losses that took its money, which is what the journal says. */
  if (settlesFromCatalog(biz.typeId)) {
    const coverDays = shopShelfCoverDays(biz, cat && cat.items && cat.items.some(i => Number(i.units) > 0) ? cat.items : restockRateItems(cat, biz));
    if (coverDays !== null && coverDays < SHOP_COVER_WARN_DAYS) {
      if (biz.shelfWarnMonthKey !== shelfMonthKey) {
        biz.shelfWarnMonthKey = shelfMonthKey;
        biz.shelfWarning = { days: Math.round(coverDays * 10) / 10, month: shelfMonthKey };
        const q = shopRestockQuote(S, biz, undefined, cat && cat.items);
        recordJournal(S, `${biz.name}: the shelf has ${Math.round(coverDays)} day${Math.round(coverDays) === 1 ? '' : 's'} of trade left and the shop could not buy more out of its own money${q.ok ? ` (it needs ${formatMoney(q.cost, S.country)})` : ''}.`, 'money');
      }
    } else if (coverDays !== null) {
      biz.shelfWarning = null;
    }
  }
  /* v476: goods cost follows units sold. At default prices cogsDelta is 0, so the old total cost is unchanged; a price move changes units, so cost moves with revenue. */
  /* v554 — A CATALOGUE BUSINESS PAYS ITS GOODS AND ITS NAMED OVERHEADS. The old line was one lump plus a goods
     delta, and the lump was a tenth of takings whatever the shop did. Now the goods it sold are charged in full and
     the overheads are the named lines in businessOverheads: the card machine and waste move with trade because they
     really do, and power, repairs and insurance are driven by the premises and the size of the business. */
  let other;
  let overheadLines = null;
  let stockLine = null;
  let stockShare = 0;
  /* v676bl - THE TRADE'S OWN COST, NAMED. A trade with no shelf pays the part of its catalogue cost that is not the floor's
     overheads - what it buys and the services it runs on - and that figure was only ever visible as a remainder inside
     "other". It is carried on the month now so the card can print it as a line with a name instead of a plug. */
  let tradeCostOut = null;
  let recordedTotalWins = false, recordedCostTotal = 0, recordedCostRevenue = 0, namedInsideCost = 0;
  if (cat && cat.cogs != null) {
    const oh = businessOverheads(S, biz, { takings: revenue, goods: cat.cogs, spoilage: cat.spoilage });
    /* v876 - THE CATALOGUE MONTH PAYS THE TRADE COST, AND IT IS READ OFF THE LINE THE WRITER PRICED. v689 anchored the cost at
       3.85 per cent of takings and v769 held it to a trade that buys a shelf, but it was written into the rented-shop branch only,
       so every catalogue trade - which is every footfall trade - carried 0.00 per cent where the rate is 3.85. It is a named
       line inside the overheads now (businessOverheads), priced on this month's own takings, so "other" is the goods plus the
       named lines and the card prints it by name. Parent ruling, 7 Dec 2026: one writer, one row, not a second deduction. */
    tradeCostOut = (oh.lines.find(l => l.id === 'tradeCost') || {}).amount || 0;
    /* v879 - A CATALOGUE MONTH SAYS WHAT SHARE OF ITS TAKINGS IS STOCK. The month's served re-price in businessMonthly only runs
       where stockShare is above zero, and this branch never set it, so a catalogue shop kept every takings-driven line priced on
       the door it was assumed to take while the revenue it reported was the served figure: measured on the retail shop, Egypt
       2026, its trade cost read 9.56 per cent of what it actually sold against a 3.85 rate. The share is the trade's own, from
       the same accessor the rented branch and the shelf use. */
    stockShare = Math.max(0, Number(stockShareFor(biz.typeId)) || 0);
    /* Margin rules: a catalogue trade with a recorded row total and no stock shelf (software studio) follows the same professional rule as non-catalogue trades: row total wins, scaled to settled takings, named payroll/rent inside it. */
    recordedTotalWins = biz.tradeCostRecordedV769 === true && String(biz.typeId || '') === 'software_studio';
    if (recordedTotalWins) { recordedCostTotal = Math.round((Number(otherBase) || 0) * costMult); recordedCostRevenue = Math.max(1, Number(biz.monthlyRev) || 1); namedInsideCost = staffWages + benefits + managerWage + employerCosts + rent; }
    overheadLines = oh.lines;
    other = Math.max(0, Math.round(cat.cogs + oh.total));
  } else if ((biz.stockLineV680 === true && stockShareFor(biz.typeId) > 0) || (String((biz.premises && biz.premises.kind) || '') === 'rented' && findVentureRow(S, biz.typeId))) {
    /* v676bk + v680 - ONE MONTH, NAMED PARTS, AND NO BRANCH SHADOWS ANOTHER. A fruit stall in a rented 6 m2 pitch answers to
       both questions at once: it resells stock, so it owes goods at its trade's own stock share of takings (ventureCatalog
       .stockShareFor: 65% for produce, 57.5% of cover for a bookstore, the retail catalogue's 65.1% for a retail shop), and it
       trades from rented premises, so it owes the named overhead lines priced on its own floor area and its own rent
       (businessOverheads) instead of the catalogue's flat share of assumed takings - which priced a 6 m2 pitch at a 45 m2
       shop's power, insurance, card and waste and did not move when the floor or the month did. Whatever the catalogue still
       charges the trade beyond those two - what it buys and the services it runs on - stays as recorded, less the overhead
       share of that figure, which is now priced on the real floor. Three named parts, added: goods, overheads, the rest. */
    const share = biz.stockLineV680 === true ? stockShareFor(biz.typeId) : 0;
    stockShare = share > 0 ? share : 0;
    stockLine = share > 0 ? Math.max(0, Math.round(revenue * share)) : 0;
    const oh = businessOverheads(S, biz, { takings: revenue, goods: stockLine, spoilage: 0 });
    overheadLines = oh.lines;
    let tradeCost = 0;
    /* v876 - the trade cost line the overheads writer added, where this branch has decided not to charge it (a recorded
       remainder) so it is taken back out of "other" instead of being charged beside the remainder. */
    let otherLineTradeCost = 0;
    if (String((biz.premises && biz.premises.kind) || '') === 'rented' && findVentureRow(S, biz.typeId)) {
      /* THE REST OF THE CATALOGUE COST, AS RECORDED. The catalogue states one monthly cost for the trade, written for the floor
         the trade used to open in; the part of it that is that floor's power, repairs, insurance, card and waste is the part
         now priced on the real floor, so it is taken out and the remainder stays exactly as recorded. A trade at the size it
         was modelled for therefore pays what it always paid, and a 6 m2 pitch stops paying a 45 m2 shop's bill. A business run
         from home keeps the catalogue's cost entire, because that figure is what the home model is. */
      const assumedRev = Number(biz.monthlyRev) || 0;
      const ref = catalogReferenceUnit(S, biz.typeId, biz.city);
      let refOverheads = 0;
      if (ref) {
        try {
          const refOh = businessOverheads(S, { premises: { kind: 'rented', label: ref.label, monthlyRentLocal: ref.monthlyRentLocal, areaM2: ref.areaM2, conditionPct: 90 }, typeId: biz.typeId, country: biz.country, figuresCurrency: biz.figuresCurrency || biz.country, overheadsLocalV1: biz.overheadsLocalV1 === true }, { takings: assumedRev, goods: 0 });
          /* v876 - the reference unit's overhead share is its power, repairs, insurance, card and waste, not its trade cost: the
             trade cost is charged on this shop's own takings below, and taking it out of the remainder here would remove it twice. */
          refOverheads = Math.max(0, Number(refOh.total) - ((refOh.lines.find(l => l.id === 'tradeCost') || {}).amount || 0));
        } catch (e) { refOverheads = 0; }
      }
      /* v689 RULING (parent, 5 Dec 2026): TRADE COST FOLLOWS WHAT THE TRADE BUYS, NOT THE DOOR THE LAUNCH WAS PRICED ON.
         The stall paid 1,522 of trade cost on a 6 m2 pitch (3.9% of takings, 253 a square metre) and 56,127 on a 45 m2 shop
         (18.9% of takings, 1,247 a square metre): one trade, one line, five times the cost per square metre, because the
         figure was the catalogue's remainder scaled by the modelled door. Nothing a greengrocer buys gets five times dearer
         because the shop is bigger. So trade cost is a share of what the shop actually buys - the stock it sold - at the rate
         the reference pitch itself pays, the one rung whose cost is the trade at the size it was modelled: 1,522 on 24,610 of
         purchases, 6.18%. Applied to purchases it lands at the same share of takings on every rung, and the pitch's own figure
         does not move. What the fee is made of - market fees, bags, ice, transport of stock, waste - is not sourced in this
         repo; the rate is anchored to the reference pitch until a composition is cited. */
      /* v769 - A RATE ON WHAT THE SHOP BUYS NEEDS A SHOP THAT BUYS SOMETHING.
         v689 anchored this line at 3.85 per cent of takings, the rate the reference greengrocer's pitch pays on the stock it sold
         (1522 of cost on 39,530 of purchases). That is a rate on PURCHASES, so it only means anything for a trade that resells a
         shelf: stockShareFor answers that, and it is 0 for logistics, pharmacy, print, law and every other trade whose cost is
         services, fuel, vehicles or a laboratory rather than goods. Applying the rate to them did not re-price their cost, it
         REPLACED it: an Egyptian logistics company whose row declares 486,300 EGP a month of cost (9,295 USD) was charged 30,648
         of trade cost plus its overhead lines on a 796,055 month - 53,015 all told, a tenth of what its row says it spends, and
         the row's own figure was never read. That is a fault, not a data gap: the row declares the money and the month spent
         something else. A trade with no stock share keeps the recorded remainder, which is what it paid before v689, and its
         declared cost reaches the month. The rate stays exactly where it was sourced, on the trades that buy stock. */
      const buysStock = stockShareFor(biz.typeId) > 0;
      /* v771 RULING (parent, 6 Dec 2026): THE ROW'S TOTAL WINS, IT SCALES TO THE SETTLED DOOR, AND THE PEOPLE ARE INSIDE IT.
         A v1 row's monthly cost is a TOTAL operating cost, payroll included, so charging it and then the roster's wages on top
         counted the people twice. This function only records the three figures the fold needs (the recorded total, the takings
         it was written for, and the payroll and rent named inside it); the fold in businessMonthly.js, where the settled takings
         are known, sets the line. WHAT A ROW'S MARGIN MEANS: the margin of the row's own month, with the row's own staffing and no
         role add. It is a baseline, not a target; a staffed shop is judged against the trade's sourced band. */
      recordedTotalWins = biz.tradeCostRecordedV769 === true && !buysStock;
      if (recordedTotalWins) { recordedCostTotal = Math.round((Number(otherBase) || 0) * costMult); recordedCostRevenue = Math.max(1, Number(biz.monthlyRev) || 1); namedInsideCost = staffWages + benefits + managerWage + employerCosts + rent; } /* weak2 triage: employer on-costs are inside the row total like the wages they ride on (the software branch above already named them); leaving them out charged them twice and broke every recorded-total margin */
      /* v876 - ONE WRITER FOR THE RATE. The trade cost is a named line inside the overheads now, priced on this month's own
         takings, so the rate is not charged a second time here: where the rate applies the line IS the line, and where the row's
         recorded remainder applies (an old save that never carried the v689 flag) the line is taken back out and the remainder
         stands exactly as it did, which is what keeps existing saves from moving. */
      const rateApplies = biz.tradeCostV689 === true && (buysStock || biz.tradeCostRecordedV769 !== true);
      /* v885 - A TRADE WITH NO CATALOGUE HAS NO SHELF TO BUY, SO IT PAYS NO TRADE COST. The remainder this branch charges a
         trade with a recorded row is a rate on what the shop buys, and a trade that sells no items buys nothing: measured
         Egypt 2026 car wash, 45 m2, owner-run, the month charged 19,528 of trade cost on 60,481 of takings while the card
         printed no such row at all, so the month paid a line the card never showed. stockShareFor('car_wash') is 0 and the
         overheads never add the row; this branch was the second writer. Zero here for a trade whose catalogue has no items. */
      const noShelfV885 = !(cat && Array.isArray(cat.items) && cat.items.length > 0);
      const lineTradeCost = (oh.lines.find(l => l.id === 'tradeCost') || {}).amount || 0;
      tradeCost = (rateApplies || noShelfV885)
        ? 0
        : Math.max(0, Math.round(((Number(otherBase) || 0) - refOverheads) * servedShareV687));
      tradeCostOut = rateApplies ? lineTradeCost : tradeCost;
      if (!rateApplies) otherLineTradeCost = lineTradeCost;
    }
    if (!recordedTotalWins) other = Math.max(0, Math.round(stockLine + tradeCost + oh.total - otherLineTradeCost + (cat ? cat.cogsDelta : 0)));
    else other = Math.max(0, recordedCostTotal - namedInsideCost);
  } else {
    other = Math.max(0, Math.round(otherBase * costMult * servedShareV687 + (cat ? cat.cogsDelta : 0)));
  }
  /* v574 - THE ORDER IS ITS OWN LINE, NOT INSIDE THE COSTS. Goods already charges what the items sold cost, so folding the
     purchase of what is still on the shelf into costs would charge the same stock twice. It is money out of the shop's own
     account this month, printed beside the month so he can see it. */
  const courier = courierFeeFor(biz);
  /* v838 - THE PREVIEW MONTH CHARGES THE STAFF SAVINGS LINE THE SETTLED MONTH DOES. computeBusinessMonthFull (businessMonthly)
     has folded the roster's cost saving into its month since v2.20, and this function never did: the same Egyptian shop priced
     -38,159 here and +4,403 on the month the tick actually charges, so a decision quote or a branch screen showed a worse
     month than the one that settles. Parent ruling, 7 Dec 2026: the two settlements must agree and the full one is right. The
     fold is one function (businessMonthEffects.applyStaffSavingsFold), called here before profit, tax and net are read off the
     costs, so the two months cannot drift apart again. */
  const baseCosts = rent + wages + other + remoteCost + managerWage + employerCosts + courier;
  /* v838 - the full month (businessMonthly) builds on this pl and folds the saving itself, so it asks for the base and folds once */
  const folded = opts.staffFold === false
    ? { costs: baseCosts, other, staffSavings: 0 }
    : applyStaffSavingsFold(biz, { revenue, costs: baseCosts, other, recordedTotalWins });
  const foldedCosts = folded.costs;
  other = folded.other;
  const staffSavings = Math.round(Number(folded.staffSavings) || 0);
  /* Weak29-A, corrected: the preview month carries the same VAT
     registration and amount paid over as the settled month
     (businessMonthly), so the two cannot disagree. It is NOT added to
     costs. This month's takings and costs are the trade's own
     net-of-VAT figures - the catalogue prices, the recorded row
     totals and the sourced margins are all on that basis - and the
     VAT a registered business pays over is tax it collects from
     customers on top of those prices, less the tax on what it buys:
     money held for the tax office, not a cost of the trade. Charging
     the remittance in costs without the collection it came from
     counted the tax twice, once in the calibrated prices and costs
     and again as a cost line, which is what pushed every sourced
     margin band and every recorded cost total under water. */
  const vq = vatQuote(S, biz, { revenue, costs: foldedCosts, other, rent });
  const costs = foldedCosts;
  const profit = revenue - costs;
  const taxInfo = computeBusinessTax(S, profit, biz.country || S.country, biz.figuresCurrency || biz.country || S.country);
  const tax = taxInfo.tax;
  const net = profit - tax;

  /* v578 - THE SHELF IS PAID FOR BEFORE THE HOUSEHOLD IS. When the shop's own money cannot cover the order its shelf needs,
     the rest comes out of this month's kept: the shop buys the stock first and only what is left of the month reaches the
     household. The two figures are on the month (shelfPaidFromMonth and householdPaid) so the screen can show both and the
     settlement pays the second one. The money never passes through the shop's cash account, because it was never the shop's
     cash: it was kept out of the household's share and went straight into stock. So the shop's cash and its shelf together
     move by exactly what it kept, and the shop never pays for the same stock twice. */
  /* v578 - THE SHELF IS PAID FOR BEFORE THE HOUSEHOLD IS, and that happens in businessMonthly.js, where the month's kept is
     final: this fold does not know the month effects, the growth reinvestment or the country's tax, so a figure it bought
     stock with here could be 398 out of step with the month the player reads. buyShelfFromMonth does it once, on the real
     net, and writes shelfPaidFromMonth and householdPaid on the month. */
  /* and the shelf's value is read off the shelf it now has, the order and all */
  if (settlesFromCatalog(biz.typeId)) biz.shelfValueLocal = shelfValueLocal(S, biz);

  const pl = {
    /* which path priced this month: a ledger month and a legacy month are not comparable, and a screen that puts them side
       by side has to be able to tell */
    pricedBy: cat ? 'ledger' : 'legacy',
    year: S.year, month: S.month, name: biz.name, typeId: biz.typeId, blockedRole: biz.blockedRole || null, blockedRoster: biz.blockedRoster || false, blockedOwnerQualified: biz.blockedOwnerQualified || false,
    revenue, floorCapacity, turnedAway, unitCapacity: (biz.floorCapacityV687 === true && !settlesFromCatalog(biz.typeId)) ? shopCapacityV782(S, biz) : null, rent, wages, other, courier, tradeCost: tradeCostOut, goods: cat && cat.cogs != null ? cat.cogs : (stockLine || null), stockShare, spoilage: cat && cat.spoilage != null ? cat.spoilage : null, overheads: overheadLines, remote: remoteCost, manager: managerWage, staffWages, benefits, employerCosts, staffSavings, costs, profit, tax, recordedTotalWins, recordedCostTotal, recordedCostRevenue, namedInsideCost,
    taxLabel: taxInfo.label, vat: vq.vatLocal, vatName: vq.name, vatLabel: vq.label, vatRegistered: vq.registered, net, wave: Number(wave.toFixed(3)),
    /* v614 - what the year and the sky did to this month, named, so the screen can price each one */
    variance: { causes: [...variance.causes, ...((mishaps && mishaps.causes) || [])], mult: variance.mult, capped: !!variance.capped }
  };
  if (stockOrder && stockOrder.units > 0) pl.stockOrder = stockOrder;
  if (shelfDraw) pl.shelfDraw = shelfDraw;
  /* the capacity line starts from the second month: the opening month has no staffing history to judge */
  /* v620 - EVERY MONTH SAYS WHAT LIMITED IT, OR SAYS IT DOES NOT KNOW. Capacity comes from launchRotaCapacity, the same
     function the ledger month's rota reads, so the two branches cannot drift; what the month sold was never written down,
     so it is a named unknown rather than an absent field. */
  const unknownChain = () => {
    const roles = [...new Set(staffRolesForType(biz.typeId) || [])].filter((r) => r && r !== 'manager');
    const cap = roles.length ? (launchRotaCapacity(S, biz.typeId, roles) || {}).unitsMonth : null;
    const units = Number.isFinite(Number(cap)) && Number(cap) > 0 ? Math.round(Number(cap)) : null;
    return { limit: 'not recorded', known: false, why: 'this month was priced before the shop kept an item record, so what it sold and which of the two limited it were not written down', unitsMonth: null, wantedUnits: null, serviceUnits: units, capacityBasis: units === null ? null : 'the work schedule this venture type needs, from the same capacity function the money month reads', frontage: false };
  };
  if (cat) { pl.items = cat.items; pl.bestSellerId = cat.bestSellerId; pl.capacity = (biz.history || []).length > 0 ? cat.capacity : []; pl.demandIndex = cat.demandIndex; pl.chain = cat.chain || unknownChain(); }
  else { pl.chain = unknownChain(); }
  /* v677 - the binding limit rides with the month, in the state and in a sentence the card can print */
  pl.doorLimit = doorLimitLine(pl.chain, biz);
  if (shopCeil && shopCeil.d.ok) pl.districtCeiling = { district: shopCeil.d.district, ceiling: Math.round(shopCeil.ceilingMonthly), shops: shopCeil.shops, pool: Math.round(shopCeil.d.poolMonthly), limited: !!shopCeil.limited, chain: Math.round(shopCeil.chainMonthly), shareOfPool: shopCeil.shareOfPool };
  biz.lastPL = pl;
  /* ONE ROW PER MONTH. The month can be settled twice on the player path (a preview run, then the real one), and each
     settle pushed a row, so the Months list printed April twice: +1,725 over -1,984. The row for this month is replaced. */
  biz.history = biz.history.filter(h => !(h && Number(h.year) === Number(pl.year) && Number(h.month) === Number(pl.month)));
  biz.history.push(pl);
  if (biz.history.length > 24) biz.history = biz.history.slice(-24);
  return pl;
}

/* v578 - WHAT THE SHELF STILL NEEDS IS PAID OUT OF THE MONTH'S KEPT. The shop buys its stock out of its own cash at the end of
   the month (the order in computeBusinessMonth); when that cash cannot cover the order the shelf needs, the rest comes out of
   the month the shop has just had, before any of it reaches the household. This runs once per settle, from businessMonthly,
   because that is where the month's kept is final: the fold does not know the month effects, the growth reinvestment or the
   country's tax, and a figure bought with the wrong net leaves the shop holding stock the month never paid for. It buys the
   units, puts them on the shelf, and returns what the month paid, which is exactly what the household is not paid. It never
   touches the shop's cash: the money was never the shop's cash, it was the household's share, and it went straight into stock. */
export function buyShelfFromMonth(S, biz, monthNet) {
  const net = Math.round(Number(monthNet) || 0);
  if (!biz || !settlesFromCatalog(biz.typeId) || !(net > 0)) return { spent: 0, units: 0 };
  const last = biz.lastPL;
  if (!last || !Array.isArray(last.items)) return { spent: 0, units: 0 };
  const rateItems = restockRateItems({ items: last.items, chain: last.chain }, biz);
  const q = shopRestockQuote(S, biz, undefined, rateItems);
  if (!q.ok || !(q.cost > 0)) return { spent: 0, units: 0 };
  const pay = Math.min(q.cost, net);
  const share = pay / q.cost;
  let spent = 0, bought = 0;
  biz.shelf = biz.shelf || {};
  for (const l of q.lines) {
    /* the month can never buy more stock than it kept: each line is trimmed until what it adds still fits inside pay */
    let units = Math.floor(l.units * share);
    while (units > 0 && spent + Math.round(units * l.unitCost) > pay) units -= 1;
    if (!(units > 0)) continue;
    shelfAddStock(S, biz, l.id, units, l.unitCost);
    spent += Math.round(units * l.unitCost);
    bought += units;
  }
  if (!(bought > 0) || !(spent > 0)) return { spent: 0, units: 0 };
  biz.shelfValueLocal = shelfValueLocal(S, biz);
  return { spent, units: bought };
}

/* ------------------------------------------------------------------ *
   Run ops with caps + cooldowns. Effects are temporary buffs, never a
   permanent ratchet. A second click inside the cooldown is refused
   plainly, with the month it can be used again.
   ------------------------------------------------------------------ */
export function runBusinessOp(S, bizRef, opIdRaw) {
  ensureExtendedState(S);
  const opId = normalizeBusinessOpId(opIdRaw);
  const biz = resolveBusiness(S, bizRef);
  if (!biz) return { ok: false, msg: 'No active enterprise.' };
  const info = businessOpInfo(S, biz, opId);
  if (!info.available) {
    /* v2.20 merge — a REMOVED op (food Refresh Menu, retail Run a
       Promotion) is not "used recently": it no longer exists, and the
       Decisions tab holds the real one. Say so plainly instead of
       printing a 0-month cooldown. */
    if (info.removed) return { ok: false, msg: `${info.label} was removed: ${info.effect.replace(/^Removed: /, '')}` };
    return { ok: false, msg: `${info.label} was used recently, available again in ${info.availableInMonths} month${info.availableInMonths > 1 ? 's' : ''} (${info.nextAvailableLabel}).` };
  }
  if (info.cost > 0 && (S.money?.cash || 0) < info.cost) {
    return { ok: false, msg: `Need ${formatMoney(info.cost, S.country)} for ${info.label}.` };
  }
  const now = businessMonthIndex(S);
  if (info.cost > 0) walletMove(S, -info.cost, `${biz.name}, ${info.label}`, 'business');
  biz.lastOpUsed[opId] = now;
  if (opId === 'rd') {
    biz.buffs.rdUntil = now + 12;
    S.skills.creativity = clamp((S.skills.creativity || 40) + 3);
    recordJournal(S, `${info.label} at ${biz.name}: ${info.effect}.`, 'work');
    return { ok: true, msg: `${biz.name}: ${info.label}, ${info.effect}. Can be used again in 12 months.` };
  }
  if (opId === 'bonus') {
    biz.buffs.bonusUntil = now + 3;
    /* v2.17: the Team Bonus no longer lifts the player's social
       standing — that +3 lived in this business file, and the round
       requires zero occurrences of the word in business systems code.
       The player's standing itself (field, default, profile display,
       marriage/gig/event uses) is untouched. */
    applyStaffBonus(biz); /* W2: the whole team feels it (morale +10 each) */
    recordJournal(S, `${info.label} at ${biz.name}: ${info.effect}.`, 'work');
    return { ok: true, msg: `${biz.name}: ${info.label}, ${info.effect}. Can be used again in 3 months.` };
  }
  /* pricing: toggle premium <-> value. */
  const nextDir = (biz.buffs.pricingDir === 1) ? -1 : 1;
  biz.buffs.pricingDir = nextDir;
  biz.buffs.pricingUntil = now + 1;
  biz.pricingMode = nextDir === 1 ? 'premium' : 'value';
  recordJournal(S, `${biz.name} repositioned to ${nextDir === 1 ? 'premium pricing' : 'value pricing'}: ${info.effect}.`, 'work');
  return { ok: true, msg: `${biz.name}: now ${nextDir === 1 ? 'premium' : 'value'} positioning. Can change again next month.` };
}

/* v2.47 — once the player's status is valid, a fronted registration moves
   back to their name (see createBusiness). */
export function regulariseBusinessOwnership(S, bizId) {
  const biz = (S.career.businesses || []).find(b => b && b.id === bizId);
  if (!biz) return { ok: false, msg: 'No such company.' };
  if (!biz.registeredOwnerId) return { ok: false, msg: 'This company is already registered in your name.' };
  if (!canLegallyEarnSalary(S)) return { ok: false, msg: 'Your status still does not allow you to hold the registration.' };
  const owner = (S.people || {})[biz.registeredOwnerId];
  biz.familyCoOwners = (biz.familyCoOwners || []).filter(c => c.personId !== biz.registeredOwnerId);
  biz.equityOwned = Math.min(100, (biz.equityOwned ?? 49) + 51);
  biz.registeredOwnerId = null;
  recordJournal(S, `${owner ? (owner.fullName || owner.firstName) : 'Your family member'} signed ${biz.name} over to you. Your residency is valid now, so the registration moves into your name.`, 'business');
  return { ok: true, msg: `${biz.name} is now registered in your name.` };
}
