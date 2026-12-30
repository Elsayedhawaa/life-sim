import { businessBookCurrency, setBookCurrency, getBookCurrency } from '../core/businessRecord.js';
import{growthStage,internationalQuote,internationalReadiness,renderInternational}from './businessInternational.js';
import { supplierOptions, chosenSupplier, inputForItem } from './businessSuppliers.js';
import{productLaunchOptions,productLaunchCost}from './businessProducts.js';
import{BUSINESS_IMPROVEMENTS,improvementQuote,capacityBoundLastMonth}from './businessImprovements.js';
import{staffingRequirement}from './businessSafety.js';
import{businessProfile}from './businessProfiles.js';
import{hasCatalog,settlesFromCatalog,displayCatalogFor,catalogCardHtml,migrateLegacyPrices,setItemPriceMult,itemPriceMult,catalogVentureId,catalogItemIds,DRINK_IDS,PASTRY_IDS,shopTicketLocal}from './businessCatalog.js';
import{getVentureCatalog}from '../data/ventureCatalog.js';
import{benefitsCost}from './businessBenefits.js';
import{houseBusiness}from './businessPremises.js';
import{fulfillEmployeeRequest}from './businessPeople.js';
/* ============================================================================
   World Life 2.0 — Business Operations (v2.17 W4: §5, operate the business)
   A real operating menu inside each business: Stock, Pricing, Suppliers,
   Staff (rota), Marketing, Premises, Cash. Each section is a real set of
   actions with real numbers and real consequences in the NEXT month's
   P&L — never a score, never a forecast, never an estimate.

   THE monthEffects CONTRACT (W2's fold reads this object; this file only
   stamps it and resolves it — it NEVER writes the P&L directly and
   NEVER touches the settlement):
   - Action functions stamp one-month effects into biz.monthEffects via
     addMonthEffect() at commit time (marketing revenueAdd, rota
     costAdd / revenueAdd). Fields: { revenueMult, revenueAdd, costAdd,
     repeatRateDelta, moraleDelta, notes }. Defaults when absent:
     revenueMult 1, revenueAdd 0, costAdd 0, repeatRateDelta 0,
     moraleDelta 0, notes []. Several effects in one month ADD into the
     one object (revenueMults multiply together, the rest add).
   - Settlement-resolved effects (stock on hand, prices, supplier
     deliveries) are computed by applyOperationsEffects(S, biz) at
     settlement time from the persistent state on the biz record, and
     MERGED into the same biz.monthEffects — so the fold reads one
     object, however the effect got there.
   - foldMonthEffectsIntoPL(S, biz, pl, eff) is the reference fold the
     coordinator wires into computeBusinessMonthFull right after the
     per-industry decisions fold (step 6): it applies revenueMult /
     revenueAdd / costAdd to the P&L, recomputes profit/tax/net on the
     folded numbers, applies repeatRateDelta to biz.repeatRate and
     moraleDelta to staff morale, then clears biz.monthEffects
     (consumed — one month only). Idempotent within a month via
     biz._opsAppliedMonth, the same guard pattern businessMonthly.js
     uses (biz._monthlyFoldMonth).

   PERSISTENT STATE on the biz record (plain fields, documented here):
   - biz.stockLevel (number, units on hand). A month usually sells
     opsMonthlyUnits; stock 0 -> sales fall 45% that month; stock above
     what the month sells is written off as waste (costAdd).
   - biz.prices { itemId: { price, standard } } — the price list the
     player sets. Above standard by 15%+ is "high" (more money per
     sale, some customers stop coming back); below by 15%+ is "low"
     (less margin, customers come back).
   - biz.supplier { id, name, priceMult, reliability } — the supplier
     the business buys from. A cheap supplier costs less per unit but
     can fail to deliver (reliability 0.70); a reliable one costs more
     and almost always delivers (0.98).
   - biz.pendingDeliveries [{ id, qty, unitCost, supplierId,
     supplierName, reliability, orderedMonth, landsMonth, cost }] —
     stock ordered but not yet arrived. Resolved at the next
     settlement: delivered -> stockLevel += qty and the cost lands in
     that month's P&L (costAdd); failed -> nothing arrives, nothing is
     charged, the shelves stay empty (stock-out).
   - biz.opsMarketing { monthIdx, counts: { channelId: n } } — how many
     times each marketing channel was bought this month (diminishing
     returns: 2nd spend same channel same month is worth half).
   - biz.opsRota { monthIdx, overtime: [staffId], dayOff: [staffId] } —
     who did overtime / took a day off this month (one each per person
     per month).
   - biz.opsLog [{ year, month, text }] — last 20 operating actions,
     shown at the bottom of the menu.
   - biz.lastSupplierOutcome { year, month, text } — the last failed
     delivery, also shown by the decisions render (it already reads
     this field).
   - biz._opsAppliedMonth / biz._opsAppliedEffects — the once-a-month
     guard + cached result for applyOperationsEffects.

   CASH: withdraw / reinvest / pay-down-debt are the v2.14 functions,
   reused exactly (withdrawBusinessCash, reinvestBusinessCash,
   payExtraOnBusinessLoan) through thin wrappers — their behaviour,
   including the tax on withdrawal, is unchanged. No cash action was
   missing, so no new cash function was invented here.
   PREMISES: maintenance reuses repairBusinessPremises; expansion
   reuses expandBusiness (level) and openBranch (branch API) — this
   file does not modify those systems. Moving reuses W1's rule: a
   business in a new city starts with repeat customers at 0.30.
   ========================================================================== */

import { rand, clamp } from '../core/rng.js';
import { ensureExtendedState, nextId, recordJournal, walletMove } from '../core/schema.js';
import { getCountry, countryNameInSentence, formatMoney, COUNTRY_IDS, aboutMoney } from '../data/countries.js';
import {
  industryForBusiness, businessMonthIndex, computeBusinessTax, expandBusiness, businessValuation
,
  catalogLocalPrice} from './businessEngine.js';
import { repairBusinessPremises, repairCostLocal } from './businessPremises.js';
/* v2.20 I4 — branchSetupCost is gone with the second branch UI (below):
   the Branches section is the ONE branch offer UI now. openBranch stays
   for the opsOpenBranch action helper. */
import { openBranch } from './businessBranches.js';
import { withdrawBusinessCash, reinvestBusinessCash } from './businessExits.js';
import { payExtraOnBusinessLoan, getBusinessLoan } from './businessLoans.js';
/* v2.18 W3 — disabled buttons state their reason with the central helper,
   never a bare title tooltip or a one-off muted span. */
import { lockReason } from '../ui/lockReason.js';

/* ------------------------------------------------------------------ *
   Catalogues — per industry group. Prices are the business's OWN
   numbers: an average ticket is monthlyRev / monthlyUnits, and each
   item is a fraction of that ticket, so a Cairo cafe and a London
   clinic both get prices in their own currency at their own scale.
   No invented currency scale, no forecast.
   ------------------------------------------------------------------ */
export const OPS_CATALOGUE = {
  food: {
    label: 'Food & Hospitality', monthlyUnits: 800,
    items: [
      { id: 'drink', label: 'Coffee & tea', frac: 0.12 },
      { id: 'main', label: 'Main dish', frac: 1.0 },
      { id: 'dessert', label: 'Dessert & cake', frac: 0.45 }
    ]
  },
  retail: {
    label: 'Retail & Trade', monthlyUnits: 400,
    items: [
      { id: 'everyday', label: 'Everyday item', frac: 0.5 },
      { id: 'mid', label: 'Mid-range item', frac: 1.0 },
      { id: 'premium', label: 'Premium item', frac: 2.2 }
    ]
  },
  tech: {
    label: 'Startup / Tech', monthlyUnits: 40,
    items: [
      { id: 'support', label: 'Support hour', frac: 0.6 },
      { id: 'licence', label: 'Licence / seat', frac: 1.0 },
      { id: 'project', label: 'Project package', frac: 3.0 }
    ]
  },
  health: {
    label: 'Health', monthlyUnits: 200,
    items: [
      { id: 'consult', label: 'Consultation', frac: 1.0 },
      { id: 'treatment', label: 'Treatment session', frac: 1.8 },
      { id: 'product', label: 'Medicine & products', frac: 0.5 }
    ]
  },
  services: {
    label: 'Services', monthlyUnits: 120,
    items: [
      { id: 'small', label: 'Small job', frac: 0.45 },
      { id: 'standard', label: 'Standard job', frac: 1.0 },
      { id: 'halfday', label: 'Half-day booking', frac: 1.6 }
    ]
  }
};

export const OPS_SUPPLIERS = {
  food: [
    { id: 'budget_bulk', name: 'Budget Bulk Traders', priceMult: 0.85, reliability: 0.70, blurb: 'Cheap, but 3 deliveries in 10 never arrive.' },
    { id: 'freshline', name: 'Freshline Wholesale', priceMult: 1.10, reliability: 0.98, blurb: 'Costs more, delivers 98 times in 100.' }
  ],
  retail: [
    { id: 'discount_import', name: 'Discount Import Co.', priceMult: 0.85, reliability: 0.70, blurb: 'Cheap, but 3 deliveries in 10 never arrive.' },
    { id: 'meridian', name: 'Meridian Trade Supplies', priceMult: 1.10, reliability: 0.98, blurb: 'Costs more, delivers 98 times in 100.' }
  ],
  tech: [
    { id: 'cutrate', name: 'Cut-Rate Cloud & Parts', priceMult: 0.85, reliability: 0.70, blurb: 'Cheap, but 3 deliveries in 10 never arrive.' },
    { id: 'vertex', name: 'Vertex Systems Supply', priceMult: 1.10, reliability: 0.98, blurb: 'Costs more, delivers 98 times in 100.' }
  ],
  health: [
    { id: 'valuemed', name: 'ValueMed Distributors', priceMult: 0.85, reliability: 0.70, blurb: 'Cheap, but 3 deliveries in 10 never arrive.' },
    { id: 'medsupply', name: 'Certified MedSupply', priceMult: 1.10, reliability: 0.98, blurb: 'Costs more, delivers 98 times in 100.' }
  ],
  services: [
    { id: 'bargain_trade', name: 'Bargain Trade Services', priceMult: 0.85, reliability: 0.70, blurb: 'Cheap, but 3 deliveries in 10 never arrive.' },
    { id: 'reliable_trade', name: 'Reliable Trade Partners', priceMult: 1.10, reliability: 0.98, blurb: 'Costs more, delivers 98 times in 100.' }
  ]
};

/* Weak9-B: a spend returns about one and a half times its cost in
   takings before the goods those sales carry — a good local ad, not a
   printer. It was two and a half times, with no goods charged. */
export const OPS_MARKETING_CHANNELS = [
  { id: 'flyers', label: 'Flyers & local posters', costFrac: 0.02, revFrac: 0.03, blurb: 'Cheap and local, a poster in the window, flyers on the street.' },
  { id: 'social', availableFrom: 2008, label: 'Social media ads', costFrac: 0.04, revFrac: 0.06, blurb: 'Reaches people nearby who have never heard of you.' },
  { id: 'radio', label: 'Radio & local paper', costFrac: 0.08, revFrac: 0.12, blurb: 'The expensive one, the whole neighbourhood hears about you.' }
];
/* Priced on the takings the shop actually settled, not the stored
   reference month, which can be twice the real one. */
export function marketingBase(biz) {
  return Math.max(0, Number(biz?.lastPL?.revenue) || Number(biz?.monthlyRev) || 0);
}

/* Diminishing returns: the 1st spend on a channel in a month is worth
   full value, the 2nd half, the 3rd a quarter, the 4th and later a
   tenth. The player is told so on the button and in the section text. */
export const OPS_MARKETING_DIMINISH = [1, 0.5, 0.25, 0.1];
export const OPS_STOCKOUT_MULT = 0.55; /* no stock on hand: sales fall 45% */
export const OPS_PRICE_HIGH_RATIO = 1.15;
export const OPS_PRICE_LOW_RATIO = 0.85;
export const OPS_PRICE_HIGH_REV = 1.04; /* per high-priced item */
export const OPS_PRICE_HIGH_REPEAT = -0.012;
export const OPS_PRICE_LOW_REV = 0.97; /* per low-priced item */
export const OPS_PRICE_LOW_REPEAT = 0.006;
export const OPS_SECTIONS = ['Stock', 'Pricing', 'Suppliers', 'Staff', 'Marketing', 'Place', 'Cash'];

/* ------------------------------------------------------------------ *
   State + small helpers
   ------------------------------------------------------------------ */
export function opsGroupForBusiness(biz) {
  const ind = industryForBusiness(biz?.typeId, biz?.name);
  return OPS_CATALOGUE[ind] ? ind : 'services';
}
export function usesPhysicalStock(biz){return ['food','retail'].includes(opsGroupForBusiness(biz))||/pharmacy|mobile_shop|factory|manufactur|bookstore|flower|agro_export|textile|fashion|print_shop/.test(biz?.typeId||'');}
export function operationsCatalogue(biz){
 const id=biz?.typeId||'',base=OPS_CATALOGUE[opsGroupForBusiness(biz)];
 const profile=/fruit/.test(id)?[['small','Small produce basket',.45],['basket','Weekly produce basket',1],['box','Family produce box',2]]:
 /bakery/.test(id)?[['bread','Bread loaf',.3],['pastry','Pastry',.5],['cake','Whole cake',2]]:
 /caf|roast/.test(id)?[['coffee','Coffee',.4],['tea','Tea',.25],['sandwich','Sandwich',1]]:
 /pharmacy/.test(id)?[['otc','OTC medicine pack',1],['care','Personal care item',.5],['supply','First-aid kit',1.5]]:
 /tutor|education|school/.test(id)?[['lesson','Group lesson',.5],['private','Private lesson',1],['course','Short course',3]]:
 /clean/.test(id)?[['visit','Home cleaning visit',1],['deep','Deep clean',2],['office','Office cleaning visit',1.5]]:
 /car_wash/.test(id)?[['basic','Exterior wash',.5],['full','Inside & outside wash',1],['detail','Detailing service',2.5]]:
 /salon|barber/.test(id)?[['cut','Haircut',1],['style','Hair styling',1.5],['color','Colour service',2.5]]:null;
 const specific=profile||businessProfile(id)?.products.map((label,i)=>['product_'+i,label,[.5,1,2][i]]);
 const monthlyUnits=/caf|roast/.test(id)?12000:/fruit/.test(id)?4000:/bakery/.test(id)?5000:base.monthlyUnits;
 const items=specific?specific.map(([id,label,frac])=>({id,label,frac})):base.items;
 return{...base,monthlyUnits,items:[...items,...(biz.productLaunches||[])]};
}
export function opsMonthlyUnits(biz) {
  return operationsCatalogue(biz).monthlyUnits;
}
/* Weak9-B: the units a month actually sells, from its settled takings
   at its own ticket, capped at the catalogue figure. A fruit stall
   filed at 4,000 units a month settled takings for about 600, so a
   "month of stock" pack bought seven months and the waste charge
   buried the shop. Packs, the order cap and the stock-out rule all
   read this one demand. */
export function opsEffectiveDemand(S, biz) {
  const cap = opsMonthlyUnits(biz);
  const rev = Number(biz?.lastPL?.revenue) || 0;
  if (!(rev > 0)) return cap;
  const ticket = opsAvgTicket(S, biz);
  if (!(ticket > 0)) return cap;
  return Math.max(1, Math.min(cap, Math.round(rev / ticket)));
}
/* v2.20 I3 — one unit price per VENTURE, not per business record: a
   branch prices the same goods the same way as its parent. A branch's
   own monthlyRev is its share of the parent's takings, so a ticket
   computed from it (the Alexandria kiosk: 5,225 / 800 = 7, cost 3)
   contradicts the parent's (20,900 / 800 = 26, cost 13) for the same
   fruit. The ticket is read from the parent's takings instead; a
   branch whose parent is gone falls back to its own. */
export function opsPricingBusiness(S, biz) {
  setBook(S, biz);
  if (biz && biz.isBranch && biz.parentBusinessId && S && Array.isArray(S.career?.businesses)) {
    const parent = S.career.businesses.find(b => b && b.id === biz.parentBusinessId);
    if (parent) return parent;
  }
  return biz;
}
export function opsAvgTicket(S, biz) {
  setBook(S, biz);
  /* v556 — A SHOP IS PRICED FROM WHAT IT SELLS, NOT FROM ITS REVENUE DIVIDED BY A FIXED UNIT COUNT. A roastery on 12,000
     units a month against 42,266 of takings averaged 3.5 a cup, so its whole price list came out as 1 and 3. The ticket
     now comes from the type's own price: its catalogue for a venture that has one, the company's own unit price for an
     enterprise, and only then the old division. */
  const priced = opsPricingBusiness(S, biz) || biz;
  /* v557 - ONLY A VENTURE THAT SETTLES FROM ITS CATALOGUE IS PRICED FROM IT. A roastery that shows the cafe's list but
     settles on the door chain keeps the ticket its own takings imply; pricing it off the list cut his Cairo shop's
     takings from 104,396 to 17,050 while its stock cost fell with them and the month declared a profit it never made. */
  const own = settlesFromCatalog(priced?.typeId) ? shopTicketLocal(S, priced) : 0;
  if (own > 0) return Math.max(1, Math.round(own));
  const unit = Number(priced?.enterprise?.price) || 0;
  if (unit > 0) return Math.max(1, Math.round(unit));
  return Math.max(1, Math.round((Number(priced?.monthlyRev) || 0) / opsMonthlyUnits(priced)));
}
/* Cost of one unit of stock before the supplier's price: 45% of the
   average ticket (the goods cost less than they sell for). */
export function opsBaseUnitCost(S, biz) {
  setBook(S, biz);
  return Math.max(1, Math.round(opsAvgTicket(S, biz) * 0.45));
}
export function opsUnitCost(S, biz) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  return Math.max(1, Math.round(opsBaseUnitCost(S, biz) * (Number(biz.supplier?.priceMult) || 1)));
}
export function opsSuppliersFor(biz) {
  return OPS_SUPPLIERS[opsGroupForBusiness(biz)];
}

export function emptyMonthEffects() {
  return { revenueMult: 1, revenueAdd: 0, costAdd: 0, repeatRateDelta: 0, moraleDelta: 0, notes: [] };
}

/* Merge one partial effect into biz.monthEffects (revenueMults
   multiply together, everything else adds, notes append). */
export function addMonthEffect(biz, partial = {}) {
  if (!biz) return emptyMonthEffects();
  /* v2.17 merge — stamping an effect IS operating the business: from
     now on the settlement resolves stock/prices/deliveries for it. */
  biz.opsEngaged = true;
  if (!biz.monthEffects || typeof biz.monthEffects !== 'object') biz.monthEffects = emptyMonthEffects();
  const me = biz.monthEffects;
  if (partial.revenueMult != null && Number.isFinite(partial.revenueMult)) me.revenueMult = (Number(me.revenueMult) || 1) * partial.revenueMult;
  me.revenueAdd += Math.round(partial.revenueAdd || 0);
  if (partial.footfallShare != null && Number.isFinite(partial.footfallShare)) me.footfallShare = (Number(me.footfallShare) || 0) + partial.footfallShare;
  me.costAdd += Math.round(partial.costAdd || 0);
  me.repeatRateDelta += Number(partial.repeatRateDelta) || 0;
  me.moraleDelta += Number(partial.moraleDelta) || 0;
  if (partial.notes) me.notes.push(...(Array.isArray(partial.notes) ? partial.notes : [partial.notes]));
  return me;
}

export function ensureOpsState(S, biz) {
  setBook(S, biz);
  if (!biz) return null;
  const cat = operationsCatalogue(biz);
  if (typeof biz.stockLevel !== 'number' || Number.isNaN(biz.stockLevel)) biz.stockLevel = cat.monthlyUnits;
  if (!biz.prices || typeof biz.prices !== 'object') biz.prices={};
  const avg=opsAvgTicket(S,biz);
  /* v556 — A PRICE LIST THAT READ 1 EGP A COFFEE IS REPAIRED ONCE. The old ticket made every stored price nonsense, so
     the first load after this rebuilds the list from the type's own ticket and stamps the version; after that the
     player's own prices stand. */
  /* v557 - PIASTRES, NOT A BIGGER TICKET. In 1997 money a cafe's whole menu prices out at 1, 1 and 3 pounds, so every
     item looked identical. The price list now keeps the piastres the ticket implies; the Products card prints them. */
  const reprice = Number(biz.pricesVersion) !== 3;
  for(const it of cat.items){
    if(reprice || !biz.prices[it.id]||!(Number(biz.prices[it.id].standard)>0)){
      const p=Math.max(0.01,Math.round(avg*it.frac*100)/100);biz.prices[it.id]={price:p,standard:p};
    }
  }
  biz.pricesVersion = 3;
  if (!biz.supplier || typeof biz.supplier !== 'object') {
    biz.supplier = { ...opsSuppliersFor(biz)[1] }; /* reliable one by default */
  }
  if (!Array.isArray(biz.pendingDeliveries)) biz.pendingDeliveries = [];
  if (!biz.monthEffects || typeof biz.monthEffects !== 'object') biz.monthEffects = emptyMonthEffects();
  if (!biz.opsMarketing || typeof biz.opsMarketing !== 'object') biz.opsMarketing = { monthIdx: -1, counts: {} };
  if (!biz.opsRota || typeof biz.opsRota !== 'object') biz.opsRota = { monthIdx: -1, overtime: [], dayOff: [] };
  if (!Array.isArray(biz.opsLog)) biz.opsLog = [];
  return biz;
}

function escHtml(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* v560 book rule, one owner in core/businessRecord.js (Phase 5): setBook sets the one BOOK, fmt reads it. */
const setBook = setBookCurrency;
function fmt(S, n) { return formatMoney(Number(n) || 0, getBookCurrency() || (S && S.country)); }
function nowIdx(S) { return businessMonthIndex(S); } /* one helper, core/monthIndex.js (Phase 5) */
function logOps(S, biz, text) {
  biz.opsLog.unshift({ year: S.year, month: S.month, text });
  if (biz.opsLog.length > 20) biz.opsLog = biz.opsLog.slice(0, 20);
  recordJournal(S, text, 'career');
}
function resetMonthlyTrackers(S, biz) {
  const now = nowIdx(S);
  if (biz.opsMarketing.monthIdx !== now) biz.opsMarketing = { monthIdx: now, counts: {} };
  if (biz.opsRota.monthIdx !== now) biz.opsRota = { monthIdx: now, overtime: [], dayOff: [] };
}

/* Weak9-B operating honesty. One gate, read by the button and by the
   engine, so a spend the screen disables cannot be bought through the
   action and a spend the screen prices is the spend that settles.
   Marketing brings people; it cannot sell past the door, the team, or
   the floor, and on an anchored catalogue shop the door ceiling (v656)
   caps every lift, so the spend would buy nothing there at all. */
export function marketingGate(S, biz) {
  if (!biz) return { blocked: true, reason: 'No business selected.', headroomRevenue: null };
  /* Weak24-B: a detailed company's month never reads the legacy
     month-effects these ads stamp, so on an enterprise or tech
     consultancy at its capacity ceiling (or anywhere) the spend
     settled as a pure loss with a promised lift printed beside it.
     Its demand lever is the operating desk, modelled; refuse here. */
  if (biz.enterprise || biz.tech) return { blocked: true, kind: 'detailed', headroomRevenue: null, reason: 'This detailed company settles demand through its operating desk, and legacy ads would buy nothing it can record (modelled). Nothing was charged.' };
  const chain = biz.lastPL?.chain || null;
  const teamUnits = Number(chain?.serviceUnits) || 0;
  const soldUnits = Number(chain?.unitsMonth) || 0;
  const unitPrice = soldUnits > 0 ? (Number(biz.lastPL?.revenue) || 0) / soldUnits : 0;
  const headroomUnits = teamUnits > 0 ? Math.max(0, teamUnits - soldUnits) : null;
  const headroomRevenue = headroomUnits == null ? null : Math.round(headroomUnits * unitPrice);
  const doorFull = biz.premises?.kind === 'home' || (Number(chain?.conversion) || 0) >= 0.295;
  const teamBound = chain?.limit === 'service' || chain?.limit === 'staff';
  const chainUnknown = !!chain && chain.known === false;
  const floorBound = Number(biz.lastPL?.turnedAway) > 0 && Number(biz.lastPL?.floorCapacity) > 0
    && Number(biz.lastPL?.revenue) >= Number(biz.lastPL?.floorCapacity);
  const anchoredCatalogue = settlesFromCatalog(biz.typeId) && biz.demandAnchorV656 === true;
  /* A catalogue shop's ads ride the door (footfallShare, below), so
     they can fill the gap between what it sold and its street's
     ceiling — and no further. That gap caps the promise. */
  const ceilingUnits = Number(chain?.doorCeilingUnits) || 0;
  const doorHeadroomRevenue = ceilingUnits > 0 && soldUnits > 0 ? Math.round(Math.max(0, ceilingUnits - soldUnits) * unitPrice) : null;
  const cappedHeadroom = [headroomRevenue, doorHeadroomRevenue].filter(x => x != null);
  const effectiveHeadroom = cappedHeadroom.length ? Math.min(...cappedHeadroom) : null;
  const base = { headroomRevenue: effectiveHeadroom, headroomUnits, teamUnits, soldUnits, doorFull, teamBound, chainUnknown, floorBound, anchoredCatalogue };
  if (anchoredCatalogue && effectiveHeadroom != null && effectiveHeadroom <= 0) return { ...base, blocked: true, kind: 'anchored', reason: 'This shop already takes all the trade its street brings. Paid ads cannot lift it past that door; a busier district, a bigger unit, or better prices are what move it.' };
  if (doorFull) return { ...base, blocked: true, kind: 'door', reason: biz.premises?.kind === 'home' ? 'A shop at home takes all the trade a house door can. Sign a lease on Places and the spend has somewhere to go.' : 'This shop converts every visitor its street brings. A bigger unit or a busier district is what lifts it.' };
  /* Weak24-B: the gate read only the chain's limit label, so a month
     bound by the shelf (limit 'stock', wanted past sold), a team at
     exactly its hand-over figure under a 'people' label, a licensed
     roster turning work away, or a district pool already taken all
     sold ads that settled as a pure loss (salon radio 3,477 and cafe
     radio 5,587 each delivered 0 extra takings). One capacity read,
     shared with the rebrand gate, blocks every ceiling the settled
     month recorded, before the unknown-chain refusal so the reason
     names the ceiling, modelled. */
  const capacity = capacityBoundLastMonth(biz);
  if (capacity.bound && capacity.kind !== 'floor') return { ...base, blocked: true, kind: 'capacity', capacityKind: capacity.kind, reason: capacity.reason };
  if (teamBound) return { ...base, blocked: true, kind: 'team', reason: `Last month the shop sold ${soldUnits.toLocaleString('en-US')} items and the team could hand over ${teamUnits.toLocaleString('en-US')}. More customers cannot become more sales until someone is hired or a shift is added, so the spend would buy nothing.` };
  if (floorBound) return { ...base, blocked: true, kind: 'floor', reason: 'Last month this place already served everyone its floor can hold and turned people away. More customers cannot become more sales here; a bigger place is what lifts it.' };
  if (chainUnknown) return { ...base, blocked: true, kind: 'unknown', reason: `${chain.why}. There is no figure for what the team could hand over last month, so there is no honest number to promise you here.` };
  return { ...base, blocked: false, reason: '' };
}
/* Extra sales are not free money: they carry the goods they sell. The
   share is the month's own goods-and-trade share of takings, bounded. */
export function directCostShare(biz) {
  const pl = biz?.lastPL;
  if (pl && Number(pl.revenue) > 0) {
    const share = ((Number(pl.goods) || 0) + (Number(pl.tradeCost) || 0)) / Number(pl.revenue);
    if (share > 0) return Math.min(0.75, Math.max(0.15, share));
  }
  return 0.45;
}
/* One person, one day: a day's takings shared across the heads who
   serve them. A sole worker's day off shuts the shop for that day;
   one of twenty barely dents it. */
export function dayOffLostSales(biz) {
  const heads = Math.max(1, (biz?.staff || []).length);
  const base = Number(biz?.lastPL?.revenue) || Number(biz?.monthlyRev) || 0;
  return Math.max(1, Math.round(base / 26 / heads));
}
/* Trade the shop actually lost last month, priced: the only trade
   overtime can win back. No lost trade, overtime buys nothing. */
export function lostTradeRevenue(biz) {
  const pl = biz?.lastPL; if (!pl) return 0;
  const chain = pl.chain || {};
  const sold = Number(chain.unitsMonth) || 0;
  const unitPrice = sold > 0 ? (Number(pl.revenue) || 0) / sold : 0;
  const lostUnits = Math.max(Number(chain.queueLost) || 0, Number(chain.lostUnits) || 0);
  return Math.max(Math.round(lostUnits * unitPrice), Math.round(Number(pl.turnedAway) || 0), Math.round(Number(pl.handsTurnedAway) || 0));
}

/* ------------------------------------------------------------------ *
   STOCK — order stock (paid on delivery, in next month's P&L).
   ------------------------------------------------------------------ */
export const OPS_STOCK_PACKS = [
  { id: 'week', label: 'One week of stock', frac: 0.25 },
  { id: 'fortnight', label: 'Two weeks of stock', frac: 0.5 },
  { id: 'month', label: 'One month of stock', frac: 1 }
];

export function orderStock(S, biz, qty, opts = {}) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  if(!usesPhysicalStock(biz))return{ok:false,msg:'This business sells services. No stock order required.'};
  /* Weak9-B: a catalogue shop buys its goods as it sells them and its
     shelf restocks itself (v558). A stock order here charged the same
     goods a second time — a month of bakery stock landed as a 250,000
     cost on a 50,000 month. The shelf is managed on Products. */
  if (settlesFromCatalog(biz.typeId)) return { ok: false, msg: `${biz.name} buys what it sells as it sells it, and its shelf restocks itself. Ordering stock here would charge the same goods twice, so there is nothing to order; the shelf is on Products.` };
  const q = Math.max(0, Math.round(Number(qty) || 0));
  if (q <= 0) return { ok: false, msg: 'Order how many units? Pick a pack size.' };
  const demandCap = opsEffectiveDemand(S, biz) * 2;
  const alreadyComing = (biz.pendingDeliveries || []).reduce((n, d) => n + (Number(d.qty) || 0), 0);
  if (q + alreadyComing > demandCap) return { ok: false, msg: `That is more than two months of stock for ${biz.name} (${demandCap.toLocaleString('en-US')} units)${alreadyComing ? `, and ${alreadyComing.toLocaleString('en-US')} units are already on their way` : ''}. Stock past what the month sells is wasted, so order at most ${(demandCap - alreadyComing).toLocaleString('en-US')} units.` };
  const unitCost = opsUnitCost(S, biz);
  const cost = Math.round(q * unitCost);
  if ((Number(S.money?.cash) || 0) < cost) {
    return { ok: false, msg: `Ordering ${Number(q).toLocaleString('en-US')} units from ${biz.supplier.name} costs ${fmt(S, cost)}. You have ${fmt(S, S.money?.cash || 0)} in cash.` };
  }
  const now = nowIdx(S);
  const sup = biz.supplier;
  biz.pendingDeliveries.push({
    id: nextId(S, 'opdel'), qty: q, unitCost, supplierId: sup.id, supplierName: sup.name,
    reliability: sup.reliability, orderedMonth: now, landsMonth: now + 1, cost
  });
  const promised = `${Number(q).toLocaleString('en-US')} units from ${sup.name} for ${fmt(S, cost)}, arrives next month if the delivery comes through (${Math.round(sup.reliability * 100)}% of deliveries arrive). If it fails, nothing arrives and nothing is charged, but the shelves stay empty.`;
  logOps(S, biz, `Ordered ${Number(q).toLocaleString('en-US')} units from ${sup.name} for ${biz.name} (${fmt(S, cost)}), due next month.`);
  biz.opsEngaged = true; /* ordering stock means the player operates this business now */
  return {
    ok: true, qty: q, unitCost, cost, supplier: sup.name, reliability: sup.reliability, landsMonth: now + 1,
    promised, promisedNumbers: { qty: q, unitCost, cost, landsMonth: now + 1 },
    msg: `Ordered ${Number(q).toLocaleString('en-US')} units from ${sup.name} for ${fmt(S, cost)}. ${promised}`
  };
}

/* ------------------------------------------------------------------ *
   PRICING — set prices per item. The effect is read from biz.prices
   at settlement (pricingEffectFor), so it always matches the list.
   ------------------------------------------------------------------ */
export function pricingEffectFor(S, biz) {
  setBook(S, biz);
  /* v484 - THE MIGRATION READS THE SAVED PRICE LIST BEFORE ANYTHING REWRITES IT. migrateLegacyPrices works out the move
     from the ratio of a saved price to its standard, and ensureOpsState writes biz.prices for the operations catalogue's
     items. For a restaurant and a gym those are the same ids the legacy list used, so calling ensureOpsState first
     overwrote the saved 1.2 with the ops default (6/12/24 for a restaurant, 13/26/52 for a gym) before the migration
     could read it, and the move was dropped in silence. Bakery and salon were unaffected only because their ops ids are
     bread/pastry/cake and cut/style/colour, so the legacy product_0..2 rows survived. The migration now runs first, and
     the ops defaults fill in afterwards. */
  if (hasCatalog(biz.typeId)) { migrateLegacyPrices(biz); ensureOpsState(S, biz); return { revenueMult: 1, repeatRateDelta: 0, lines: [] }; }
  ensureOpsState(S, biz);
  const cat = operationsCatalogue(biz);
  let revenueMult = 1, repeatRateDelta = 0;
  const lines = [];
  for (const it of cat.items) {
    const p = biz.prices[it.id] || { price: it.frac, standard: it.frac };
    const std = Number(p.standard) || 1;
    const ratio = (Number(p.price) || 0) / std;
    if (ratio >= OPS_PRICE_HIGH_RATIO) {
      revenueMult *= OPS_PRICE_HIGH_REV;
      repeatRateDelta += OPS_PRICE_HIGH_REPEAT;
      lines.push(`${it.label} is priced high (${fmt(S, p.price)} vs the usual ${fmt(S, std)}). More money per sale, but some customers stop coming back.`);
    } else if (ratio <= OPS_PRICE_LOW_RATIO) {
      revenueMult *= OPS_PRICE_LOW_REV;
      repeatRateDelta += OPS_PRICE_LOW_REPEAT;
      lines.push(`${it.label} is priced low (${fmt(S, p.price)} vs the usual ${fmt(S, std)}), less profit on each sale, but customers come back.`);
    }
  }
  return { revenueMult, repeatRateDelta, lines };
}

export function setPrice(S, biz, itemId, dir) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  /* v554 — A CATALOGUE BUSINESS PRICES ITS ITEMS, NOT THE OLD THREE-ITEM LIST. This wrote biz.prices, which the catalogue
     settlement never reads, so the toast said the new price while the month went on selling at the old one; and the
     legacy migration ran after the write and reset it as well. Now the migration runs first and the tap moves the item's
     own price multiplier, which is the number the settlement and the Products tab both use. */
  if (hasCatalog(biz.typeId)) {
    migrateLegacyPrices(biz);
    /* The old list's names stand for groups of catalogue items, the same groups the migration uses: coffee and tea are the
       drinks, sandwich is the pastries. A tap on "Coffee +10%" moves every drink, which is what it always meant. */
    const LEGACY_GROUP = { coffee: DRINK_IDS, tea: DRINK_IDS, sandwich: PASTRY_IDS };
    const groupIds = LEGACY_GROUP[itemId] || [itemId];
    /* v804 - THE SAME ALIAS, A THIRD CONSUMER THAT MISSED IT. This looked the item up in the DATA module's catalogue, which
       carries no alias, so on a roastery it found nothing and the tap fell through to the legacy three-item list: the
       Products tab of a roastery refused every price ("This business prices: Coffee, Tea, Sandwich.") while v557 says a
       roastery carries the cafe's product list precisely so its owner can price one. Through the alias the item is found and
       the multiplier the month charges is the one the toast promises. */
    const vItem = getVentureCatalog(catalogVentureId(biz.typeId))?.items.find(i => groupIds.includes(i.id));
    if (vItem) {
      const ledgerItem = (biz.catalog?.items || []).find(i => i.id === itemId);
      /* the standard price is the catalogue's own local price for the item, from the one price scale, so the toast can
         always name a real figure even before the first month has built the ledger */
      const basePrice = Math.max(1, Math.round(Number(ledgerItem?.basePrice) || catalogLocalPrice(S, vItem.priceUsd2026, biz.typeId) || 0));
      const curMult = itemPriceMult(biz, vItem.id);
      const nextMult = dir === 'std' ? 1 : dir === 'up' ? curMult * 1.1 : dir === 'down' ? curMult * 0.9 : null;
      if (nextMult === null) return { ok: false, msg: 'Raise, lower, or reset the price.' };
      let set = { ok: true, mult: curMult };
      for (const gid of groupIds) { const one = setItemPriceMult(biz, gid, nextMult); if (one.ok) set = one; }
      if (!set.ok) return set;
      const price = Math.max(1, Math.round(basePrice * set.mult));
      const label = groupIds.length > 1 ? (itemId === 'sandwich' ? 'The pastries' : 'Every drink') : vItem.label;
      const ratio = set.mult;
      const state = ratio >= OPS_PRICE_HIGH_RATIO
        ? 'priced high, more money per sale, but some customers stop coming back'
        : ratio <= OPS_PRICE_LOW_RATIO
          ? 'priced low, less profit on each sale, but customers come back'
          : 'Usual price';
      logOps(S, biz, `${label} at ${biz.name} is now ${fmt(S, price)} (usual ${fmt(S, basePrice)}), ${state}.`);
      biz.opsEngaged = true;
      return {
        ok: true, itemId, item: label, price, standard: basePrice, ratio,
        /* Weak9-B: this promised the whole price list moved takings
           x1.000 whatever the tap did. The tap moves this item's own
           price; how many sell at it is the door's answer, not a
           multiplier anyone can promise here. */
        promised: `${label} at ${fmt(S, price)}, ${Math.round(ratio * 100)}% of the usual ${fmt(S, basePrice)} (${state}). Each sale brings that price; a dearer item sells fewer, a cheaper one sells more.`,
        promisedNumbers: { price, standard: basePrice, ratio, priceMult: set.mult },
        msg: `${label} at ${biz.name} is now ${fmt(S, price)}, ${state}.`
      };
    }
  }
  const cat = operationsCatalogue(biz);
  const item = cat.items.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: `This business prices: ${cat.items.map(i => i.label).join(', ')}.` };
  const cur = biz.prices[itemId] || { price: 0, standard: 0 };
  const std = Number(cur.standard) || Math.max(1, Math.round(opsAvgTicket(S, biz) * item.frac));
  let price = Number(cur.price) || std;
  const cents=n=>Math.round((n+Number.EPSILON)*100)/100;
  if (dir === 'up') price = Math.min(cents(std * 1.3), cents(price + std * 0.1));
  else if (dir === 'down') price = Math.max(cents(std * 0.7), cents(price - std * 0.1));
  else if (dir === 'std') price = std;
  else return { ok: false, msg: 'Raise, lower, or reset the price.' };
  biz.prices[itemId] = { price, standard: std };
  const ratio = price / std;
  const eff = pricingEffectFor(S, biz);
  const state = ratio >= OPS_PRICE_HIGH_RATIO
    ? 'priced high, more money per sale, but some customers stop coming back'
    : ratio <= OPS_PRICE_LOW_RATIO
      ? 'priced low, less profit on each sale, but customers come back'
      : 'Usual price';
  logOps(S, biz, `${item.label} at ${biz.name} is now ${fmt(S, price)} (usual ${fmt(S, std)}), ${state}.`);
  biz.opsEngaged = true; /* setting a price means the player operates this business now */
  return {
    ok: true, itemId, item: item.label, price, standard: std, ratio,
    promised: `${item.label} at ${fmt(S, price)} (${state}). The whole price list moves next month's money taken in ×${eff.revenueMult.toFixed(3)} and repeat customers ${eff.repeatRateDelta >= 0 ? '+' : ''}${(eff.repeatRateDelta * 100).toFixed(1)}%.`,
    promisedNumbers: { price, standard: std, ratio, revenueMult: eff.revenueMult, repeatRateDelta: eff.repeatRateDelta },
    msg: `${item.label} at ${biz.name} is now ${fmt(S, price)}, ${state}.`
  };
}

/* ------------------------------------------------------------------ *
   SUPPLIERS — switch supplier (free; it changes what future orders
   cost and whether they arrive).
   ------------------------------------------------------------------ */
export function chooseSupplier(S, biz, supplierId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  /* Weak9-B: this supplier only prices stock orders, and a catalogue
     shop places none (above). Switching it there changed nothing. */
  if (settlesFromCatalog(biz.typeId)) return { ok: false, msg: `${biz.name} buys its goods as it sells them, so this stock supplier never prices anything for it. Who it buys its inputs from is the choice above.` };
  const sup = opsSuppliersFor(biz).find(s => s.id === supplierId);
  if (!sup) return { ok: false, msg: `Suppliers here: ${opsSuppliersFor(biz).map(s => s.name).join(', ')}.` };
  if (biz.supplier?.id === sup.id) return { ok: false, msg: `${biz.name} already buys from ${sup.name}.` };
  biz.supplier = { ...sup };
  const unitCost = opsUnitCost(S, biz);
  logOps(S, biz, `${biz.name} now buys from ${sup.name}, ${fmt(S, unitCost)} a unit, ${Math.round(sup.reliability * 100)}% of deliveries arrive.`);
  biz.opsEngaged = true; /* switching supplier means the player operates this business now */
  return {
    ok: true, supplier: sup.name, priceMult: sup.priceMult, reliability: sup.reliability, unitCost,
    promised: `From now on a unit costs ${fmt(S, unitCost)} (${sup.priceMult}× the base cost) and ${Math.round(sup.reliability * 100)}% of deliveries arrive.`,
    promisedNumbers: { priceMult: sup.priceMult, reliability: sup.reliability, unitCost },
    msg: `${biz.name} now buys from ${sup.name}, ${fmt(S, unitCost)} a unit, ${Math.round(sup.reliability * 100)}% of deliveries arrive.`
  };
}

/* ------------------------------------------------------------------ *
   STAFF — the rota. Overtime costs extra pay in next month's P&L and
   tires the person out (their morale falls now, so the card shows it);
   a day off costs a little revenue next month and rests them.
   ------------------------------------------------------------------ */
export function setOvertime(S, biz, staffId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  resetMonthlyTrackers(S, biz);
  const emp = (biz.staff || []).find(e => e.id === staffId);
  if (!emp) return { ok: false, msg: 'That person does not work here.' };
  if (biz.opsRota.overtime.includes(staffId)) return { ok: false, msg: `${emp.name} is already on overtime this month.` };
  if (biz.opsRota.dayOff.includes(staffId)) return { ok: false, msg: `${emp.name} already has a day off this month, not overtime too.` };
  /* Weak9-B: overtime was a pure penalty — extra pay and tired staff,
     and not one extra sale, because nothing read it. Extra hours only
     win back trade the shop actually turned away, so that is what it
     is priced on now, and where nobody was turned away it is refused
     instead of sold. Each person on overtime can win back at most
     their share of the lost trade, and the goods those sales carry
     are charged with them. */
  const lost = lostTradeRevenue(biz);
  if (lost <= 0) return { ok: false, msg: `Nobody was turned away at ${biz.name} last month, so overtime would buy no extra sales — only extra pay and a tired ${emp.name}. It pays when the queue is losing trade.` };
  const alreadyOn = biz.opsRota.overtime.length;
  const heads = Math.max(1, (biz.staff || []).length);
  const revenueAdd = Math.max(0, Math.round(Math.min(lost / heads, lost - alreadyOn * (lost / heads))));
  if (revenueAdd <= 0) return { ok: false, msg: `The team already on overtime covers the trade ${biz.name} turned away last month. More overtime would buy nothing.` };
  const cost = Math.max(1, Math.round((Number(emp.wageLocal) || 0) * 0.25));
  const directCost = settlesFromCatalog(biz.typeId) ? 0 : Math.round(revenueAdd * directCostShare(biz));
  biz.opsRota.overtime.push(staffId);
  emp.morale = clamp(Math.round(Number(emp.morale) || 0) - 6, 5, 100);
  addMonthEffect(biz, { revenueAdd, costAdd: cost + directCost, notes: [`Overtime for ${emp.name}, ${fmt(S, cost)} extra pay in this month's costs, winning back about ${fmt(S, revenueAdd)} of the trade turned away last month${directCost ? `, and ${fmt(S, directCost)} of goods those sales carry` : ''}.`] });
  logOps(S, biz, `${emp.name} is on overtime at ${biz.name}, ${fmt(S, cost)} extra pay next month to win back about ${fmt(S, revenueAdd)} of turned-away trade, and they are tired (morale ${Math.round(emp.morale)}).`);
  return {
    ok: true, staffId, name: emp.name, cost, revenueAdd, directCost,
    promised: `Overtime costs ${fmt(S, cost)} extra pay in next month's costs and wins back about ${fmt(S, revenueAdd)} of the ${fmt(S, lost)} of trade turned away last month${directCost ? `, less ${fmt(S, directCost)} of goods those sales carry` : ''}. ${emp.name}'s morale falls 6 (tired staff make mistakes).`,
    promisedNumbers: { costAdd: cost + directCost, revenueAdd, directCost, moraleDelta: -6 },
    msg: `${emp.name} is on overtime, ${fmt(S, cost)} extra pay next month, about ${fmt(S, revenueAdd)} of turned-away trade won back, morale −6.`
  };
}

export function giveDayOff(S, biz, staffId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  resetMonthlyTrackers(S, biz);
  const emp = (biz.staff || []).find(e => e.id === staffId);
  if (!emp) return { ok: false, msg: 'That person does not work here.' };
  if (biz.opsRota.dayOff.includes(staffId)) return { ok: false, msg: `${emp.name} already has a day off this month.` };
  if (biz.opsRota.overtime.includes(staffId)) return { ok: false, msg: `${emp.name} is on overtime this month, not a day off too.` };
  fulfillEmployeeRequest(S,biz,emp,'rest');
  const lostSales = dayOffLostSales(biz); /* Weak9-B: a day's takings across the heads serving them, not a flat 2% a head however big the team */
  biz.opsRota.dayOff.push(staffId);
  emp.morale = clamp(Math.round(Number(emp.morale) || 0) + 8, 5, 100);
  addMonthEffect(biz, { revenueAdd: -lostSales, notes: [`${emp.name} took a day off, ${fmt(S, lostSales)} less money taken in this month (one person short).`] });
  logOps(S, biz, `${emp.name} took a day off from ${biz.name}, ${fmt(S, lostSales)} less money taken in next month, and they are rested (morale ${Math.round(emp.morale)}).`);
  return {
    ok: true, staffId, name: emp.name, lostSales,
    promised: `A day off costs ${fmt(S, lostSales)} in lost sales next month, and ${emp.name}'s morale rises 8 (a rested person works better).`,
    promisedNumbers: { revenueAdd: -lostSales, moraleDelta: 8 },
    msg: `${emp.name} took a day off, ${fmt(S, lostSales)} less money taken in next month, morale +8.`
  };
}

/* ------------------------------------------------------------------ *
   MARKETING — spend on a channel now (cash out now, through the
   ledger like any decision cost); new customers arrive next month
   (revenueAdd). Diminishing returns per channel per month.
   ------------------------------------------------------------------ */
export function spendMarketing(S, biz, channelId) {
  if (!biz) return { ok: false, msg: 'No business selected.' };
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  resetMonthlyTrackers(S, biz);
  const ch = OPS_MARKETING_CHANNELS.find(c => c.id === channelId);
  if (!ch || (ch.availableFrom && S.year < ch.availableFrom)) return { ok: false, msg: `Channels: ${OPS_MARKETING_CHANNELS.filter(c => !c.availableFrom || S.year >= c.availableFrom).map(c => c.label).join(', ')}.` }; /* Phase 6 era gate */
  /* Weak9-B: the engine now refuses exactly what the screen disables
     (one gate, marketingGate), the extra sales carry their goods, and
     saturation is across channels, not per channel — buying all three
     channels at full value every month was a guaranteed printer
     (spend 14% of takings, book 31% more takings, no goods charged).
     The first spend of the month is worth full value, the second half,
     the third a quarter, whichever channel they are on: the same
     neighbourhood has only so many people who have not heard of you. */
  const gate = marketingGate(S, biz);
  if (gate.blocked) return { ok: false, msg: `${ch.label} would buy nothing here. ${gate.reason}` };
  const cost = Math.max(1, Math.round(marketingBase(biz) * ch.costFrac));
  if ((Number(S.money?.cash) || 0) < cost) {
    return { ok: false, msg: `${ch.label} costs ${fmt(S, cost)}, you have ${fmt(S, S.money?.cash || 0)} in cash.` };
  }
  const n = Number(biz.opsMarketing.counts[channelId] || 0);
  const sequence = Object.values(biz.opsMarketing.counts).reduce((a, b) => a + (Number(b) || 0), 0);
  const factor = OPS_MARKETING_DIMINISH[Math.min(sequence, OPS_MARKETING_DIMINISH.length - 1)];
  let revenueAdd = Math.max(1, Math.round(marketingBase(biz) * ch.revFrac * factor));
  /* The headroom caps the month's spends together, not each one alone:
     three spends each under the door's gap still promised past it. */
  const alreadyPromised = sequence === 0 ? 0 : Math.max(0, Number(biz.opsMarketing.promisedRevenueAdd) || 0);
  if (gate.headroomRevenue != null) revenueAdd = Math.min(revenueAdd, Math.max(0, gate.headroomRevenue - alreadyPromised));
  if (revenueAdd <= 0) return { ok: false, msg: `${ch.label} would buy nothing here. The team can hand over no more than it sold last month.` };
  const directCost = settlesFromCatalog(biz.typeId) ? 0 : Math.round(revenueAdd * directCostShare(biz));
  walletMove(S, -cost, `${ch.label}, ${biz.name}`, 'business');
  biz.opsMarketing.counts[channelId] = n + 1;
  biz.opsMarketing.promisedRevenueAdd = alreadyPromised + revenueAdd;
  /* Weak9-B: on a catalogue shop the ads bring people through the door
     (footfallShare, the hook the manager and reinvestment already
     ride), capped by the gate at what the door and team can serve;
     the items they buy make the takings and carry their own goods.
     Stamped as flat takings, the v656 door ceiling threw the whole
     spend away and the month delivered none of it. */
  if (settlesFromCatalog(biz.typeId)) {
    const baseRev = Math.max(1, Number(biz.lastPL?.revenue) || Number(biz.monthlyRev) || 1);
    addMonthEffect(biz, { footfallShare: revenueAdd / baseRev, notes: [`${ch.label}, about ${aboutMoney(revenueAdd, getBookCurrency() || S.country)} more money taken in next month (estimate), from more people through the door (spend #${sequence + 1} this month${sequence > 0 ? ', worth less than the first' : ''}).`] });
  } else {
    addMonthEffect(biz, { revenueAdd, costAdd: directCost, notes: [`${ch.label}, about ${aboutMoney(revenueAdd, getBookCurrency() || S.country)} more money taken in next month (estimate)${directCost ? `, and ${fmt(S, directCost)} of goods those extra sales carry` : ''} (spend #${sequence + 1} this month${sequence > 0 ? ', worth less than the first' : ''}).`] });
  }
  logOps(S, biz, `Spent ${fmt(S, cost)} on ${ch.label} for ${biz.name}, ${fmt(S, revenueAdd)} more money taken in next month${directCost ? ` less ${fmt(S, directCost)} of goods` : ''} (spend #${sequence + 1} this month).`);
  return {
    ok: true, channelId, channel: ch.label, cost, revenueAdd, directCost, spendNumber: sequence + 1, factor,
    promised: `${ch.label} costs ${fmt(S, cost)} now and brings about ${aboutMoney(revenueAdd, getBookCurrency() || S.country)} more money taken in next month (estimate)${directCost ? `, of which ${fmt(S, directCost)} goes on the goods those sales carry` : ''}. This is spend #${sequence + 1} this month${sequence === 0 ? ', a second spend this month is worth half as much, whichever channel it is on' : ', diminishing returns, each spend this month is worth less than the one before'}.`,
    promisedNumbers: { cost, revenueAdd, directCost, spendNumber: sequence + 1, factor },
    msg: `Spent ${fmt(S, cost)} on ${ch.label}, ${fmt(S, revenueAdd)} more money taken in next month${directCost ? `, less ${fmt(S, directCost)} of goods` : ''}.`
  };
}

/* ------------------------------------------------------------------ *
   PREMISES — maintain (existing repair), expand (existing level /
   branch APIs), move (new city, W1's 0.30 repeat rule).
   ------------------------------------------------------------------ */
export function maintainPremises(S, biz) {
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const r = repairBusinessPremises(S, biz);
  if (r && r.ok) biz.opsEngaged = true; /* a real repair means the player operates this business now */
  return r;
}

export function opsExpandBusiness(S, biz) {
  setBook(S, biz);
  ensureExtendedState(S);
  const r = expandBusiness(S, biz);
  if (r && r.ok) biz.opsEngaged = true; /* a real expansion means the player operates this business now */
  return r;
}

export function opsOpenBranch(S, biz, cityId, opts = {}) {
  setBook(S, biz);
  ensureExtendedState(S);
  const r = openBranch(S, biz, cityId, opts);
  if (r && r.ok) biz.opsEngaged = true; /* a real branch means the player operates this business now */
  return r;
}

export function opsMoveCost(S, biz) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  return Math.max(1, Math.round((Number(biz.monthlyRev) || 0) * 0.25 + (Number(biz.premises?.monthlyRentLocal) || 0)));
}

/* v532 — THE SAME RULE FOR A CITY MOVE. Moving a shop to another city costs money, resets its repeat customers to 30% and
   puts it back on home premises: three things a player must see before the tap. This preview returns them in numbers, and
   moveBusiness refuses without opts.confirmedMove so no button can relocate a shop on one tap. */
export function businessCityMovePreview(S, biz, newCity) {
  setBook(S, biz);
  if (!biz) return { ok: false, msg: 'No business to move.' };
  const countryId = biz.country || S.country;
  const cities = getCountry(countryId).cities || [];
  if (!newCity || !cities.includes(newCity)) return { ok: false, msg: 'Move where? Pick a city in the same country.' };
  if (newCity === biz.city) return { ok: false, msg: `${biz.name} is already in ${newCity}.` };
  const cost = opsMoveCost(S, biz);
  const last = biz.lastPL || null;
  const rev = last ? Math.round(Number(last.revenue) || 0) : 0;
  const curRepeat = Number(biz.repeatRate ?? 0.5);
  /* the repeat effect is the one the P&L already uses: revenue multiplier moves by (repeat - 0.5) x 0.4 */
  const repeatFactorNow = 1 + (curRepeat - 0.5) * 0.4;
  const repeatFactorThen = 1 + (0.30 - 0.5) * 0.4;
  const revThen = Math.round(rev * (repeatFactorThen / Math.max(0.01, repeatFactorNow)));
  const net = last ? Math.round(Number(last.net) || 0) : null;
  return {
    ok: true, from: biz.city, to: newCity, cost, rev, revThen, curRepeat, newRepeat: 0.30, net,
    netThen: net === null ? null : net - (rev - revThen),
    sameCity: false
  };
}

export function moveBusiness(S, biz, newCity, opts = {}) {
  setBook(S, biz);
  ensureExtendedState(S);
  ensureOpsState(S, biz);
  if (!biz) return { ok: false, msg: 'No business selected.' };
  const countryId = biz.country || S.country;
  const cities = getCountry(countryId).cities || [];
  if (!newCity || !cities.includes(newCity)) {
    return { ok: false, msg: `Move where? ${biz.name} can move to another city in ${countryNameInSentence(countryId)}: ${cities.filter(c => c !== biz.city).join(', ')}.` };
  }
  if (newCity === biz.city) return { ok: false, msg: `${biz.name} is already in ${newCity}.` };
  const cost = opsMoveCost(S, biz);
  /* v532 — a shop that has traded is never relocated on one tap: the screen shows the cost, the customer reset and the
     takings before and after, and calls back with confirmedMove. */
  if ((biz.history || []).length > 0 && opts.confirmedMove !== true) {
    const preview = businessCityMovePreview(S, biz, newCity);
    if (preview.ok) return { ok: false, needsMoveConfirm: true, kind: 'city', preview, msg: `This moves ${biz.name} to ${newCity}. Check what it costs and what it does to its customers first.` };
  }
  if ((Number(S.money?.cash) || 0) < cost) {
    return { ok: false, msg: `Moving ${biz.name} to ${newCity} costs ${fmt(S, cost)}. You have ${fmt(S, S.money?.cash || 0)} in cash.` };
  }
  const oldCity = biz.city;
  biz.city = newCity;
  /* v561 - A MOVE IS A MOVE TO A UNIT. The old lease does not travel: the business takes the smallest real unit in the
     city it moves to, at that city's rent, and a city where nothing can be rented refuses the move before the cost is
     taken. Home is not an address, so it is never the destination. */
  /* v642 - a tech founder at its Home studio takes the studio with it: the room is the bottom rung of its own ladder, not an
     address to be found, so the move does not rent the lease desk's consulting room (rent 240 in the USA, 36,000 in Egypt). */
  const homeStudio = biz.typeId === 'tech_founder' && biz.tech && biz.tech.office === 'home';
  if (!homeStudio && !houseBusiness(S, biz)) {
    biz.city = oldCity;
    return { ok: false, msg: `There is no unit to rent in ${newCity}. ${biz.name} stays in ${oldCity} and nothing was charged.` };
  }
  walletMove(S, -cost, `Moved ${biz.name} from ${oldCity} to ${newCity}`, 'business');
  /* W1's new-city rule: nobody knows you there yet — repeat customers
     start at 30%. The base P&L's repeat effect then cuts next month's
     revenue until regulars build up again. */
  biz.repeatRate = 0.30;
  biz.opsEngaged = true; /* moving the business means the player operates it now */
  biz.remote = newCity !== S.city;

  logOps(S, biz, `Moved ${biz.name} from ${oldCity} to ${newCity} for ${fmt(S, cost)}, repeat customers reset to 30% in the new city${biz.remote ? ', and it is now run remotely' : ''}.`);
  return {
    ok: true, from: oldCity, to: newCity, cost, repeatRateAfter: 0.30, remote: biz.remote,
    promised: `Moving costs ${fmt(S, cost)} now. In ${newCity} nobody knows the business yet, repeat customers reset to 30%, so next month's money taken in falls until regulars build up again.`,
    promisedNumbers: { cost, repeatRateAfter: 0.30 },
    msg: `Moved ${biz.name} to ${newCity} for ${fmt(S, cost)}, repeat customers reset to 30% in the new city.`
  };
}

/* ------------------------------------------------------------------ *
   CASH — thin wrappers over the v2.14 functions. Behaviour (including
   the tax on withdrawal) is exactly as v2.14 shipped it.
   ------------------------------------------------------------------ */
export function opsWithdrawCash(S, biz, amount) {
  setBook(S, biz);
  ensureExtendedState(S);
  const r = withdrawBusinessCash(S, biz, amount);
  if (r && r.ok) biz.opsEngaged = true;
  return r;
}
export function opsReinvestCash(S, biz, amount) {
  setBook(S, biz);
  ensureExtendedState(S);
  const r = reinvestBusinessCash(S, biz, amount);
  if (r && r.ok) biz.opsEngaged = true;
  return r;
}
export function opsPayDownDebt(S, biz, amount) {
  setBook(S, biz);
  ensureExtendedState(S);
  const r = payExtraOnBusinessLoan(S, biz, amount);
  if (r && r.ok) biz.opsEngaged = true;
  return r;
}

/* ------------------------------------------------------------------ *
   SETTLEMENT — resolve this month's operating effects into
   biz.monthEffects, for the fold to read. Called ONCE per month by
   the fold (guarded by biz._opsAppliedMonth); a second call in the
   same month returns the cached result without re-resolving.
   Order inside: deliveries first (they decide what stock is on
   hand), then prices, then stock vs what the month usually sells.
   opts.forceDelivery ('ok' | 'fail') pins a delivery outcome for
   deterministic testing; real play never sets it.
   ------------------------------------------------------------------ */
export function applyOperationsEffects(S, biz, opts = {}) {
  setBook(S, biz);
  if (!biz) return emptyMonthEffects();
  /* v2.17 merge — the stock/pricing/delivery system only runs for a
     business the player actually operates: taking any ops action sets
     biz.opsEngaged, and only then does the settlement touch stock.
     Without this gate, wiring the fold into the real settlement made
     every business burn through its starting stock in month 1 and
     then lose 45% of its sales every month after — businesses the
     player never opened the menu for starved to death (v217-verify
     3a/4a/4b/5c, v217-w2 twins). A business the player never operates
     trades exactly as it did in v2.14. Rendering the menu does NOT
     engage (ensureOpsState below is only called for engaged ones). */
  if (!biz.opsEngaged) return emptyMonthEffects();
  ensureOpsState(S, biz);
  const now = nowIdx(S);
  if (biz._opsAppliedMonth === now && !opts.force) {
    const cached = biz._opsAppliedEffects || biz.monthEffects || emptyMonthEffects();
    return { ...cached, notes: [...(cached.notes || [])] };
  }
  let revenueMult = 1, revenueAdd = 0, costAdd = 0, repeatRateDelta = 0;
  const notes = [];

  /* 1. Deliveries due this month. */
  const due = (biz.pendingDeliveries || []).filter(d => (Number(d.landsMonth) || 0) <= now);
  biz.pendingDeliveries = (biz.pendingDeliveries || []).filter(d => (Number(d.landsMonth) || 0) > now);
  for (const d of due) {
    const forced = opts.forceDelivery || d.forceDelivery || null;
    const delivered = forced === 'fail' ? false : forced === 'ok' ? true : rand(S) < (Number(d.reliability) || 0.98);
    if (delivered) {
      biz.stockLevel = (Number(biz.stockLevel) || 0) + Number(d.qty || 0);
      const dc = Math.round(Number(d.qty || 0) * (Number(d.unitCost) || 0));
      costAdd += dc;
      notes.push(`${Number(d.qty)} units arrived from ${d.supplierName}, ${fmt(S, dc)} of stock in this month's costs.`);
    } else {
      biz.lastSupplierOutcome = {
        year: S.year, month: S.month,
        text: `${d.supplierName} failed to deliver ${Number(d.qty)} units. Nothing arrived, nothing was charged, and the shelves stayed empty.`
      };
      notes.push(`${d.supplierName} failed to deliver ${Number(d.qty)} units. Nothing arrived and nothing was charged.`);
    }
  }

  /* 2. Prices (read from the price list the player set). */
  const pe = pricingEffectFor(S, biz);
  revenueMult *= pe.revenueMult;
  repeatRateDelta += pe.repeatRateDelta;
  notes.push(...pe.lines);

  /* Physical goods only. Service work does not vanish because shelves are empty. */
  /* v558 - A SHOP THAT SELLS FROM ITS ITEM LIST BUYS ITS GOODS AS IT SELLS THEM. Its month charges the input of every
     item on the line, so an empty stockLevel is not a second penalty on the same sale: the old 45% stockout cut was
     written for a model that bought a month's stock in advance and then sold from it. A catalogue business that has
     bought nothing still pays for the goods it sold, on the line. */
  if(usesPhysicalStock(biz) && !hasCatalog(biz.typeId)){
  const demand = opsEffectiveDemand(S, biz);
  const stock = Math.max(0, Math.round(Number(biz.stockLevel) || 0));
  if (stock <= 0) {
    revenueMult *= OPS_STOCKOUT_MULT;
    notes.push(`No stock on hand, with empty shelves, sales fell 45% this month (money taken in ×${OPS_STOCKOUT_MULT}).`);
  } else if (stock < demand) {
    const m = OPS_STOCKOUT_MULT + (1 - OPS_STOCKOUT_MULT) * (stock / demand);
    revenueMult *= m;
    notes.push(`Only ${Number(stock).toLocaleString('en-US')} of the ${Number(demand).toLocaleString('en-US')} units the month usually sells were on hand. Sales fell to ${Math.round(m * 100)}% (money taken in ×${m.toFixed(2)}).`);
  } else if (stock > demand) {
    /* Weak9-B: the wasted units were already paid for when the delivery
       landed. Charging their value again billed the same stock twice. */
    const waste = Math.round((stock - demand) * opsBaseUnitCost(S, biz));
    if (waste > 0) {
      notes.push(`${stock - demand} units more than the ${demand} the month sold went to waste, ${fmt(S, waste)} of stock already paid for and thrown away.`);
    }
  }
  biz.stockLevel = 0; /* sold + wasted — next month needs a new order */
  }

  /* Merge into the one monthEffects object (actions may already have
     stamped marketing / rota effects into it this month). */
  addMonthEffect(biz, { revenueMult, revenueAdd, costAdd, repeatRateDelta, notes });
  biz._opsAppliedMonth = now;
  biz._opsAppliedEffects = { ...biz.monthEffects, notes: [...biz.monthEffects.notes] };
  return { ...biz.monthEffects, notes: [...biz.monthEffects.notes] };
}

/* Reference fold (coordinator: call in computeBusinessMonthFull right
   after the per-industry decisions fold, step 6). Applies the
   monthEffects to the P&L, recomputes profit/tax/net on the folded
   numbers, applies repeatRateDelta / moraleDelta to the business
   state, then clears monthEffects (consumed — one month only). */
export function foldMonthEffectsIntoPL(S, biz, pl, eff) {
  setBook(S, biz);
  if (!pl) return pl;
  if (!biz) return pl;
  const e = eff || biz.monthEffects || emptyMonthEffects();
  if (e.revenueMult != null && e.revenueMult !== 1) pl.revenue = Math.max(0, Math.round(pl.revenue * e.revenueMult));
  if (e.revenueAdd) pl.revenue = Math.max(0, pl.revenue + Math.round(e.revenueAdd));
  if (e.costAdd) {
    pl.other = Math.max(0, (pl.other || 0) + Math.round(e.costAdd));
    pl.costs = (pl.costs || 0) + Math.round(e.costAdd);
  }
  pl.profit = pl.revenue - pl.costs;
  /* v577 - TAX FOLLOWS THE COUNTRY THE SHOP TRADES IN, not the player's. This call site passed neither the country nor the
     book, so a Manchester shop paid Egypt's brackets and its own month said so on the card. */
  const ti = computeBusinessTax(S, pl.profit, biz.country || S.country, businessBookCurrency(S, biz));
  pl.tax = ti.tax;
  pl.taxLabel = ti.label;
  pl.net = pl.profit - pl.tax;
  if (Number(e.repeatRateDelta) || 0) biz.repeatRate = clamp((Number(biz.repeatRate ?? 0.5)) + Number(e.repeatRateDelta), 0, 1);
  if (Number(e.moraleDelta) || 0) {
    for (const emp of (biz.staff || [])) emp.morale = clamp(Math.round(Number(emp.morale) || 0) + Number(e.moraleDelta), 5, 100);
  }
  pl.opsNotes = [...(e.notes || [])];
  pl.repeatRate = Number((Number(biz.repeatRate ?? 0.5)).toFixed(3));
  biz.monthEffects = emptyMonthEffects();
  biz._lastRoleEffects = null; /* the stamped role contribution goes with it */
  return pl;
}

/* ------------------------------------------------------------------ *
   RENDER — the operating menu. Seven <details> sections, collapsed by
   default; the player opens the one they want. Every button names its
   cost in plain words before committing. This file never touches
   views.js — the coordinator inserts renderOperationsMenuHtml(S, biz)
   into the business card (see PROGRESS.md for the exact anchor).
   v2.20 I4 — the card is a menu now: the sections that used to sit
   OPEN on every card live inside these <details> instead, passed in
   as `extras` by views.js (staff list + manager → Staff, premises +
   branches → Premises, loan + exits + group costs → Cash, brand →
   Marketing, group supply chain → Suppliers). No extras means the
   plain seven-section menu, as before.
   ------------------------------------------------------------------ */
export function renderOperationsMenuHtml(S, biz, extras = {}) {
  setBook(S, biz);
  if (!biz) return '';
  ensureOpsState(S, biz);
  const area=extras.area||'overview';
  /* v448 (reviewer find): the stylesheet hides the muted detail inside a flattened heading (.biz-flat-section>h4>.muted), so the comma that joined the title to that detail was left dangling ("Premises,", "Stock,", "Cash,"). The comma is dropped when the heading is flattened. */
  const flat=html=>String(html).replace(/^(\s*)<details\b[^>]*>/,'$1<section class="biz-flat-section">').replace(/<summary>([\s\S]*?)<\/summary>/,(m,inner)=>'<h4>'+inner.replace(/<\/strong>,\s*(?=<span class="muted">)/,'</strong> ')+'</h4>').replace(/<\/details>\s*$/,'</section>');
  if(area==='overview')return '';
  let content='';
  if((biz.tech||biz.enterprise)&&['products','operations','growth'].includes(area))return '';
  if(area==='products'){
    /* v474: cafe and software studio price their products on the catalogue card; the old price list no longer applies to them. */
    content = hasCatalog(biz.typeId)
      ? catalogCardHtml(S, biz)
      : (displayCatalogFor(biz.typeId) ? catalogCardHtml(S, biz, { display: true, readOnly: true }) : flat(renderPricingSectionHtml(S, biz)));
  }
  if(area==='team')content=`<h4>People</h4>${extras.staffHtml||''}<details class="biz-manager-details"><summary>Manager &amp; work schedule</summary>${extras.managerHtml||''}${flat(renderStaffRotaSectionHtml(S,biz,{}))}</details>`;
  if(area==='operations')content=flat(renderStockSectionHtml(S,biz))+flat(renderSuppliersSectionHtml(S,biz,extras))+`<details><summary>Place &amp; maintenance</summary>${flat(renderPremisesSectionHtml(S,biz,{premisesHtml:extras.premisesHtml}))}</details>`;
  if(area==='growth')content=`<h4>Invest &amp; expand</h4>    
    <details data-panel="improvements_${escHtml(biz.id)}"><summary>Monthly &amp; yearly improvements</summary><div class="muted">Monthly: review prices, stock, marketing and the team below. Yearly: invest in more capacity or equipment. Results depend on demand and costs, not guaranteed profit.</div>${Object.entries(BUSINESS_IMPROVEMENTS).map(([id,def])=>{const capRaw=id==='rebrand'?capacityBoundLastMonth(biz,{stock:false}):{bound:false};const cap={bound:capRaw.bound&&['floor','hands','district'].includes(capRaw.kind)};const detailed=!!(biz.enterprise||biz.tech);return `<div style="margin:8px 0"><button class="btn btn-sm" data-action="biz-improve" data-biz="${escHtml(biz.id)}" data-kind="${id}" ${biz.improvements?.[id]?.year===S.year||(biz.improvements?.[id]?.level||0)>=3||cap.bound||detailed?'disabled':''}>${def.label} · ${fmt(S,improvementQuote(biz,id))}</button><div class="muted">${def.desc} · once/year · ${(biz.improvements?.[id]?.level||0)}/3${cap.bound?' · at capacity last month (modelled), so repeat customers cannot become more sales yet':''}${detailed?' · legacy-shop upgrade, this detailed company would settle none of it (modelled)':''}</div></div>`;}).join('')}</details>
${flat(renderMarketingSectionHtml(S,biz,extras))}<details><summary>Branches &amp; locations</summary>${extras.branchesHtml||''}</details>${renderInternational(S,biz)}`;
  if(area==='money')content=biz.tech||biz.enterprise?`<h4>Borrowing &amp; exit</h4>${extras.loanHtml||''}${extras.exitsHtml||''}${extras.groupCashHtml||''}<p class="muted">This company's revenue and costs settle through its own reserve, not your personal cash. A month the reserve cannot cover becomes unpaid company bills; it is never taken from your own money without you choosing to fund it. Profit stays in the reserve after investors' and co-owners' shares.</p>`:flat(renderCashSectionHtml(S,biz,extras));
  return `<div class="biz-ops-menu biz-area-${area}">${content}</div>`;
}

export function renderStockSectionHtml(S, biz) {
  setBook(S, biz);
  if(!usesPhysicalStock(biz))return `<div class="muted" style="padding:10px">Service business · no stock orders. Prices, team and place affect sales.</div>`;
  /* Weak9-B: no stock packs for a catalogue shop — it buys as it sells
     and the shelf restocks itself; the pack charged the goods twice. */
  if(settlesFromCatalog(biz.typeId))return `<div class="muted" style="padding:10px">Stock · this shop buys what it sells as it sells it, and its shelf restocks itself out of the month's takings. There is no separate stock order to place; the shelf and its prices are on Products.</div>`;
  ensureOpsState(S, biz);
  const demand = opsEffectiveDemand(S, biz);
  const unitCost = opsUnitCost(S, biz);
  /* v2.20 I3 — the unit cost is what a unit costs to BUY, labelled as
     such, next to the selling price (the average ticket) and the
     takings capacity, so stock and revenue visibly reconcile: 800
     units × 26 selling price = 20,800 takings capacity against
     monthly takings of 20,900. The old bare "13 EGP a unit" read as
     the selling price and never added up. */
  const ticket = opsAvgTicket(S, biz);
  const capacity = Math.round(demand * ticket);
  const pending = (biz.pendingDeliveries || []).map(d =>
    `${Number(d.qty)} units from ${escHtml(d.supplierName)} (${fmt(S, d.cost)}) due next month`).join('; ');
  const packs = OPS_STOCK_PACKS.map(p => {
    const qty = Math.round(demand * p.frac);
    const cost = Math.round(qty * unitCost);
    const afford = (Number(S.money?.cash) || 0) >= cost;
    return `<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>${escHtml(p.label)}</strong>, ${Number(qty).toLocaleString('en-US')} units · costs ${fmt(S, unitCost)} a unit to buy from ${escHtml(biz.supplier.name)}</span>
      <span>${afford
        ? `<button class="btn btn-sm" data-action="biz-ops-stock-order" data-biz="${escHtml(biz.id)}" data-qty="${qty}">Order ${qty} units, costs ${fmt(S, cost)}</button>`
        : `<button class="btn btn-sm" disabled>Order ${qty} units, costs ${fmt(S, cost)}</button> ${lockReason('Not enough cash', `Need ${fmt(S, cost)}, you have ${fmt(S, S.money?.cash || 0)}`)}`}</span>
    </div>`;
  }).join('');
  return `
  <details class="biz-ops-stock" style="margin:6px 0;">
    <summary><strong>Stock</strong>, <span class="muted">${Math.round(Number(biz.stockLevel) || 0)} units on hand · usually sells ${demand} a month · costs ${fmt(S, unitCost)} a unit to buy (sells for about ${aboutMoney(ticket, getBookCurrency() || S.country)})</span></summary>
    <div class="muted" style="margin:4px 0;">${demand} units × ${fmt(S, ticket)} selling price = ${fmt(S, capacity)} of potential takings a month. Stock is paid for when it arrives, in next month's costs. Empty shelves lose sales; buying more than the month sells wastes money.${pending ? ` <strong>On its way:</strong> ${escHtml(pending)}.` : ''}</div>
    ${packs}
  </details>`;
}

export function renderPricingSectionHtml(S, biz) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  const cat = operationsCatalogue(biz);
  const rows = cat.items.map(it => {
    const p = biz.prices[it.id] || { price: 0, standard: 0 };
    const ratio = (Number(p.price) || 0) / (Number(p.standard) || 1);
    const state = ratio >= OPS_PRICE_HIGH_RATIO ? 'High price'
      : ratio <= OPS_PRICE_LOW_RATIO ? 'Low price' : 'Usual price';
    return `<div style="padding:4px 0;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;">
        <strong>${escHtml(it.label)}</strong><span class="muted">${fmt(S, p.price)} / unit · ${escHtml(state)}</span>
      </div>
      <div class="muted">${usesPhysicalStock(biz)?'Stock cost estimate':'Direct delivery cost allocation'} ${fmt(S,Math.round(p.standard*.45*100)/100)}/unit · contribution ${fmt(S,p.price-Math.round(p.standard*.45*100)/100)} before wages, rent &amp; tax</div>
      <div style="display:flex;gap:6px;margin-top:4px;">
        <button class="btn btn-sm" data-action="biz-ops-price" data-biz="${escHtml(biz.id)}" data-item="${escHtml(it.id)}" data-dir="up">+10%</button>
        <button class="btn btn-sm" data-action="biz-ops-price" data-biz="${escHtml(biz.id)}" data-item="${escHtml(it.id)}" data-dir="down">−10%</button>
        <button class="btn btn-sm" data-action="biz-ops-price" data-biz="${escHtml(biz.id)}" data-item="${escHtml(it.id)}" data-dir="std">Reset</button>
      </div>
    </div>`;
  }).join('');
  return `
  <details data-panel="products_${escHtml(biz.id)}" class="biz-ops-pricing" style="margin:6px 0;">
    <summary>Product prices</summary>
    <div class="muted" style="margin:4px 0;">How many you can serve ${cat.monthlyUnits} units/mo, shared across products. Price changes affect demand. <span title="Estimates, not market quotes. Direct cost is allocated rather than individually tracked per product. Price range 70–130% of usual." aria-label="Model information">ⓘ</span></div>
    ${rows}
    <details data-panel="newproduct_${escHtml(biz.id)}"><summary>Launch a new product/service</summary><div class="muted">${fmt(S,productLaunchCost(biz))} development cost. Needs average team skill 55. One a year. A bigger line sells more and costs more to run. Demand is shared, not guaranteed.</div>${productLaunchOptions(biz).map(p=>`<button class="btn btn-sm" data-action="biz-product-launch" data-biz="${escHtml(biz.id)}" data-product="${p.id}" ${biz.lastProductYear===S.year?'disabled':''}>Launch ${escHtml(p.label)} · +${Math.round(p.demandShare*100)}% sell, +${Math.round(p.costShare*100)}% running costs</button>`).join('')||'<div class="muted">All planned products launched.</div>'}</details>
  </details>`;
}

export function renderSuppliersSectionHtml(S, biz, extras = {}) {
  setBook(S, biz);
  if(!usesPhysicalStock(biz))return extras.groupSupplyHtml||'';
  ensureOpsState(S, biz);
  const rows = opsSuppliersFor(biz).map(sup => {
    const cur = biz.supplier?.id === sup.id;
    const unitCost = Math.max(1, Math.round(opsBaseUnitCost(S, biz) * sup.priceMult));
    return `<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>${escHtml(sup.name)}</strong>, costs ${fmt(S, unitCost)} a unit to buy · ${Math.round(sup.reliability * 100)}% of deliveries arrive</span>
      <span>${cur ? '<span class="muted">Current supplier</span>'
        : `<button class="btn btn-sm" data-action="biz-ops-supplier" data-biz="${escHtml(biz.id)}" data-supplier="${escHtml(sup.id)}">Switch to ${escHtml(sup.name)} (free. Next order costs ${fmt(S, unitCost)} a unit to buy)</button>`}</span>
    </div>`;
  }).join('');
  /* WHAT THE COFFEE IS BOUGHT ON. One row per supplier, three plain facts: what it does to the cost, what it does to the
     cup, and how often it turns up. The choice is free and it is the record the month reads. */
  /* Weak9-B: beans are offered only to a shop that sells coffee. A
     bakery was shown six bean houses and choosing one moved its
     demand, though it buys no beans. */
  const buysBeans = catalogItemIds(biz.typeId).some(id => inputForItem(id) === 'beans')
    || Object.keys(biz.shelf || {}).some(id => inputForItem(id) === 'beans');
  const beanNow = buysBeans ? chosenSupplier(biz, 'beans') : null;
  const beanRows = supplierOptions('beans').map(sup => {
    const cur = beanNow && beanNow.id === sup.id;
    const price = sup.priceMult < 1 ? `${Math.round((1 - sup.priceMult) * 100)}% cheaper` : sup.priceMult > 1 ? `${Math.round((sup.priceMult - 1) * 100)}% dearer` : 'the usual price';
    /* how often it lets you down, in plain words: one delivery in N, not a percentage to work out */
    const misses = Math.max(1, Math.round(100 / Math.max(1, 100 - (Number(sup.reliabilityPct) || 100))));
    const late = misses >= 50 ? 'almost never late' : `misses about 1 delivery in ${misses}`;
    return `<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>${escHtml(sup.name)}</strong> · ${escHtml(price)} · quality ${Math.round(sup.quality)} of 100 · ${escHtml(late)}</span>
      <span>${cur ? '<span class="muted">Buys here now</span>' : `<button class="btn btn-sm" data-action="biz-input-supplier" data-biz="${escHtml(biz.id)}" data-input="beans" data-supplier="${escHtml(sup.id)}">Choose</button>`}</span>
    </div>`;
  }).join('');
  return `
  <details class="biz-ops-suppliers" style="margin:6px 0;">
    <summary><strong>Suppliers</strong>, <span class="muted">${settlesFromCatalog(biz.typeId) ? (beanNow ? `beans from ${escHtml(beanNow.name)}` : 'goods bought as they sell') : `buying from ${escHtml(biz.supplier.name)} · ${Math.round((Number(biz.supplier.reliability) || 0) * 100)}% of deliveries arrive`}</span></summary>
    <div class="muted" style="margin:4px 0;">${settlesFromCatalog(biz.typeId) ? 'Switching who you buy from is free. A cheaper house costs less and brings a plainer cup; a dearer one the other way, and any of them can miss a delivery.' : 'Switching supplier is free. A cheap supplier can fail to deliver. Then nothing arrives, nothing is charged, and the shelves stay empty.'}${biz.lastSupplierOutcome ? ` <strong>Last failure:</strong> ${escHtml(biz.lastSupplierOutcome.text)}` : ''}</div>
    ${beanNow ? `<div style="margin:8px 0 2px;"><strong>Beans</strong>, <span class="muted">bought from ${escHtml(beanNow.name)}</span></div>${beanRows}` : ''}
    ${settlesFromCatalog(biz.typeId) ? '' : `<div style="margin:8px 0 2px;"><strong>Shop stock</strong>, <span class="muted">who delivers what you sell off the shelf</span></div>${rows}`}
    ${extras.groupSupplyHtml || ''}
  </details>`;
}

export function renderStaffRotaSectionHtml(S, biz, extras = {}) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  resetMonthlyTrackers(S, biz);
  const staff = biz.staff || [];
  /* v2.20 I4 — the staff list (hire / train / promote / fire) and the
     manager section live HERE now, inside Staff, not open on the card.
     The summary names the headcount and payroll so the collapsed
     section still says what it holds. */
  const payroll=staff.reduce((sum,e)=>sum+(Number(e.wageLocal)||0),0)+benefitsCost(biz);
  const summary = staff.length === 0
    ? 'nobody hired yet'
    : `${staff.length} employee${staff.length === 1 ? '' : 's'} · wage bill ${fmt(S, payroll)}/mo · work schedule`;
  if (!staff.length) {
    return `
  <details data-panel="staff_${escHtml(biz.id)}" class="biz-ops-staff" style="margin:6px 0;">
    <summary><strong>Staff</strong>, <span class="muted">${summary}</span></summary>
    <div class="muted">Cleanliness ${Math.round(biz.hygiene??80)}/100 · safety ${Math.round(biz.safety??45)}/100. Cleaners keep it clean; security cuts robbery risk.${staffingRequirement(biz)?' Core professional: '+staffingRequirement(biz)+' (staffing rule).':''}</div>
    ${extras.staffHtml || ''}
    <div class="muted">No staff to schedule, hire someone below.</div>
    ${extras.managerHtml || ''}
  </details>`;
  }
  const rows = staff.map(emp => {
    const wage = Number(emp.wageLocal) || 0;
    const otCost = Math.max(1, Math.round(wage * 0.25));
    const offCost = dayOffLostSales(biz);
    const lost = lostTradeRevenue(biz);
    const onOt = biz.opsRota.overtime.includes(emp.id);
    const onOff = biz.opsRota.dayOff.includes(emp.id);
    return `<div style="padding:4px 0;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;">
        <strong>${escHtml(emp.name)}</strong><span class="muted">${escHtml(emp.role || 'Staff member')} · ${fmt(S, wage)}/mo · morale ${Math.round(Number(emp.morale) || 0)}${onOt ? ' · on overtime this month' : ''}${onOff ? ' · day off this month' : ''}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:4px;">
        ${onOt || onOff ? '<span class="muted" style="font-size:12px;">Work schedule already set for this person this month.</span>' : `
        ${lost > 0 ? `<button class="btn btn-sm" data-action="biz-ops-overtime" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}">Overtime, costs ${fmt(S, otCost)} extra pay, wins back turned-away trade, morale −6</button>` : `<button class="btn btn-sm" disabled>Overtime, costs ${fmt(S, otCost)} extra pay</button> ${lockReason('Nobody turned away', 'Last month nobody was turned away here, so overtime would buy no extra sales.')}`}
        <button class="btn btn-sm" data-action="biz-ops-dayoff" data-biz="${escHtml(biz.id)}" data-staff="${escHtml(emp.id)}">Day off, costs ${fmt(S, offCost)} in lost sales, morale +8</button>`}
      </div>
    </div>`;
  }).join('');
  return `
  <details data-panel="staff_${escHtml(biz.id)}" class="biz-ops-staff" style="margin:6px 0;">
    <summary><strong>Staff</strong>, <span class="muted">${summary}</span></summary>
    <div class="muted">Cleanliness ${Math.round(biz.hygiene??80)}/100 · safety ${Math.round(biz.safety??45)}/100. Cleaners keep it clean; security cuts robbery risk.${staffingRequirement(biz)?' Core professional: '+staffingRequirement(biz)+' (staffing rule).':''}</div>
    ${extras.staffHtml || ''}
    <div class="muted" style="margin:4px 0;">One work schedule choice per person per month. Tired staff make mistakes. Their morale shows on the card.</div>
    ${rows}
    ${extras.managerHtml || ''}
  </details>`;
}

export function renderMarketingSectionHtml(S, biz, extras = {}) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  resetMonthlyTrackers(S, biz);
  /* v578 - A SPEND THAT CANNOT MOVE ANYTHING IS NOT OFFERED AS IF IT WOULD. A shop's takings come from its door: the people
     who pass, the share who buy, and the ticket. A home door converts at the top of the range already, so marketing there
     buys no trade and, because the brand only moves with profit, no brand either. The button says so and is disabled rather
     than taking his money for nothing. */
  const gate = marketingGate(S, biz);
  const doorFull = gate.doorFull;
  /* v618 - THE FORECAST IS WHAT THE SHOP CAN ACTUALLY SELL. The button promised a share of last month's takings whatever
     the month's limit was. A shop that sold every item its rota could hand over cannot turn more customers into more
     sales, so the promise was 2,113 EGP on a month that then delivered none of it, and the 845 EGP was gone. The forecast
     now reads the headroom the settle recorded: the items the team could hand over beyond what it sold, priced at the
     month's own average. No headroom, no offer, and the reason on the screen. */
  const chain = biz.lastPL?.chain || null;
  const teamUnits = Number(chain?.serviceUnits) || 0;
  const soldUnits = Number(chain?.unitsMonth) || 0;
  const chainLimit = String(chain?.limit || '');
  const unitPrice = soldUnits > 0 ? (Number(biz.lastPL?.revenue) || 0) / soldUnits : 0;
  const headroomUnits = teamUnits > 0 ? Math.max(0, teamUnits - soldUnits) : null;
  /* Weak24-B: the button quotes the gate's own headroom (the smaller
     of team and door-ceiling room), not a second recompute that only
     read the team, so the printed promise is the engine's promise. */
  const headroomRevenue = gate.headroomRevenue;
  /* v620 - THE TEAM IS THE LIMIT WHEN THE SETTLE SAYS SO, not when the units left over happen to be zero. His roastery sold
     18,240 items against a rota that could hand over 20,760 and still recorded limit 'service', with 2,520 items lost to the
     queue: the slack is at the counter's quiet hours, and the binding hour is the peak. More people through the door become
     more queue, not more sales, so the spend buys nothing and the screen says why. */
  const teamBound = gate.teamBound;
  const chainUnknown = gate.chainUnknown;
  const sequence = Object.values(biz.opsMarketing.counts).reduce((a, b) => a + (Number(b) || 0), 0);
  const rows = OPS_MARKETING_CHANNELS.filter(ch => !ch.availableFrom || S.year >= ch.availableFrom).map(ch => { /* Phase 6 era gate */
    const cost = Math.max(1, Math.round(marketingBase(biz) * ch.costFrac));
    const factor = OPS_MARKETING_DIMINISH[Math.min(sequence, OPS_MARKETING_DIMINISH.length - 1)];
    const promised = Math.max(1, Math.round(marketingBase(biz) * ch.revFrac * factor));
    const alreadyPromised = sequence === 0 ? 0 : Math.max(0, Number(biz.opsMarketing.promisedRevenueAdd) || 0);
    const revenueAdd = headroomRevenue == null ? promised : Math.min(promised, Math.max(0, headroomRevenue - alreadyPromised));
    const directCost = settlesFromCatalog(biz.typeId) ? 0 : Math.round(revenueAdd * directCostShare(biz));
    const capped = revenueAdd < promised;
    const afford = (Number(S.money?.cash) || 0) >= cost;
    const dimNote = sequence === 0 ? ''
      : `Spend ${sequence + 1} this month, worth ${Math.round(factor * 100)}% of the first, whichever channel it is on (the same neighbourhood saturates).`;
    return `<div style="padding:4px 0;">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;">
        <strong>${escHtml(ch.label)}</strong><span class="muted">${escHtml(ch.blurb)}</span>
      </div>
      <div style="display:flex;gap:6px;margin-top:4px;align-items:baseline;flex-wrap:wrap;">
        ${gate.blocked
          ? `<button class="btn btn-sm" disabled>Spend ${fmt(S, cost)} on ${escHtml(ch.label)}</button> ${lockReason(gate.kind === 'team' ? 'The team is the limit' : gate.kind === 'capacity' ? 'At capacity' : gate.kind === 'unknown' ? 'Not recorded' : gate.kind === 'floor' ? 'The floor is full' : 'The door is already full', gate.reason)}`
          : revenueAdd <= 0
          ? `<button class="btn btn-sm" disabled>Spend ${fmt(S, cost)} on ${escHtml(ch.label)}</button> ${lockReason('No headroom left', 'This month\'s spends already promise all the trade last month left unserved (modelled), so another spend would buy nothing.')}`
          : afford
          ? `<button class="btn btn-sm" data-action="biz-ops-market" data-biz="${escHtml(biz.id)}" data-channel="${escHtml(ch.id)}">Spend ${fmt(S, cost)} on ${escHtml(ch.label)}, +${fmt(S, revenueAdd)} money taken in next month${directCost ? `, less ${fmt(S, directCost)} of goods` : ''}</button>`
          : `<button class="btn btn-sm" disabled>Spend ${fmt(S, cost)} on ${escHtml(ch.label)}, +${fmt(S, revenueAdd)} money taken in next month</button> ${lockReason('Not enough cash', `Need ${fmt(S, cost)}, you have ${fmt(S, S.money?.cash || 0)}`)}`}
        ${dimNote ? `<span class="muted" style="font-size:12px;">${escHtml(dimNote)}</span>` : ''}
        ${capped && !teamBound ? `<span class="muted" style="font-size:12px;">The team can hand over ${headroomUnits.toLocaleString('en-US')} more items than it sold last month, so this is what the spend can add.</span>` : ''}
      </div>
    </div>`;
  }).join('');
  return `
  <details class="biz-ops-marketing" style="margin:6px 0;">
    <summary><strong>Marketing</strong>, <span class="muted">spend now, new customers arrive next month · a second spend this month is worth half, whichever channel it is on</span></summary>
    ${rows}
    ${extras.brandHtml || ''}
  </details>`;
}

export function renderPremisesSectionHtml(S, biz, extras = {}) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  const cond = Math.round(Number(biz.premises?.conditionPct ?? 90));
  const repairCost = repairCostLocal(S, biz);
  const countryId = biz.country || S.country;
  const cities = getCountry(countryId).cities || [];
  const expandCost = Math.round((Number(biz.capitalInvested) || 0) * 0.55);
  /* v2.20 I4 — the second branch UI lived here (one shop-only button
     per city, its own city rule). It is gone: the Branches section is
     the ONE branch offer UI now, and it renders inside this Premises
     section via extras.branchesHtml. Moving the business to another
     city is a different action and stays. */
  const moveCities = cities.filter(c => c !== biz.city);
  const moveCost = opsMoveCost(S, biz);
  const moveRows = moveCities.map(city => `
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>${escHtml(city)}</strong>, nobody knows you there yet, repeat customers reset to 30%</span>
      <span>${(Number(S.money?.cash) || 0) >= moveCost
        ? `<button class="btn btn-sm" data-action="biz-ops-move" data-biz="${escHtml(biz.id)}" data-city="${escHtml(city)}">Move to ${escHtml(city)}, costs ${fmt(S, moveCost)}</button>`
        : `<button class="btn btn-sm" disabled>Move to ${escHtml(city)}, costs ${fmt(S, moveCost)}</button> ${lockReason('Not enough cash', `Need ${fmt(S, moveCost)}, you have ${fmt(S, S.money?.cash || 0)}`)}`}</span>
    </div>`).join('');
  return `
  <details class="biz-ops-premises" style="margin:6px 0;">
    <summary><strong>Place</strong>, <span class="muted">${escHtml(biz.premises?.label || 'No place yet')} · condition ${cond}% · in ${escHtml(biz.city || S.city)}</span></summary>
    <div class="muted" style="margin:4px 0;">Condition below 60% drags sales down. Repairs keep it up.</div>
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>Maintain the place</strong>, repair to 100% condition</span>
      <span>${repairCost > 0
        ? `<button class="btn btn-sm" data-action="biz-ops-repair" data-biz="${escHtml(biz.id)}">Repair place, costs ${formatMoney(repairCost,biz.figuresCurrency||biz.country||S.country)}</button>`
        : '<span class="muted">Nothing to repair, condition is good, or the business runs from home.</span>'}</span>
    </div>
    <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 0;">
      <span><strong>Expand this business</strong>, grow a level (needs months trading, profitable months in a row, and a good enough team)</span>
      <span><button class="btn btn-sm" data-action="biz-ops-expand" data-biz="${escHtml(biz.id)}">Expand, costs ${fmt(S, expandCost)}</button></span>
    </div>
    ${moveRows}
    ${extras.premisesHtml || ''}
    ${extras.branchesHtml || ''}
  </details>`;
}

export function renderCashSectionHtml(S, biz, extras = {}) {
  setBook(S, biz);
  ensureOpsState(S, biz);
  const retained = Math.round(Number(biz.retainedCash) || 0);
  const loan = getBusinessLoan(S, biz);
  const reinvestDefault = Math.round((Number(biz.monthlyRev) || 0) * 0.25);
  const valuation = businessValuation(biz);
  const payExtra = loan ? [
    { label: `Pay extra ${fmt(S, Math.round(loan.monthlyPayment))} (one monthly payment)`, amount: Math.round(loan.monthlyPayment) },
    { label: `Pay extra ${fmt(S, Math.max(Math.round(loan.monthlyPayment), Math.round(loan.balance * 0.1)))} (10% of the balance)`, amount: Math.max(Math.round(loan.monthlyPayment), Math.round(loan.balance * 0.1)) }
  ] : [];
  return `
  <details class="biz-ops-cash" style="margin:6px 0;">
    <summary><strong>Cash</strong>, <span class="muted">retained cash ${fmt(S, retained)}${loan ? ` · loan balance ${fmt(S, loan.balance)}` : ' · no business loan'}</span></summary>
    <div class="muted" style="margin:4px 0;">Retained cash is money already inside the business. Not the monthly profit and loss, which already landed in your household. Withdrawing it is taxed again, under ${escHtml(countryNameInSentence(S.country))} brackets, and the month's withdrawals stack for tax. Reinvesting spends your own cash — half into stock and equipment, half getting trade — and lifts next month's money taken in once. It is spent, not parked.</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">
      <label class="muted">Withdraw <input type="number" data-ops-cash="withdraw" value="${retained}" min="0" max="${retained}" style="width:130px"> (taxed)</label>
      <button class="btn btn-sm" data-action="biz-ops-withdraw" data-biz="${escHtml(biz.id)}">Withdraw</button>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">
      <label class="muted">Reinvest <input type="number" data-ops-cash="reinvest" value="${reinvestDefault}" min="0" style="width:130px"></label>
      <button class="btn btn-sm" data-action="biz-ops-reinvest" data-biz="${escHtml(biz.id)}">Reinvest</button>
    </div>
    ${loan ? `<div style="margin-top:6px;"><strong>Pay down the loan.</strong> <span class="muted">Balance ${fmt(S, loan.balance)} · ${fmt(S, loan.monthlyPayment)}/month · ${(Number(loan.annualRate) * 100).toFixed(1)}% APR · ${loan.remainingMonths} months left.</span>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px;">
        ${payExtra.map(p => `<button class="btn btn-sm" data-action="biz-ops-paydebt" data-biz="${escHtml(biz.id)}" data-amount="${p.amount}">${escHtml(p.label)}</button>`).join('')}
      </div></div>` : `<div class="muted" style="margin-top:6px;">No business loan to pay down. The loan offers are below in this section.</div>`}
    ${extras.loanHtml || ''}
    ${extras.exitsHtml || ''}
    ${extras.groupCashHtml || ''}
    <div style="margin-top:8px;"><button class="btn btn-sm" data-action="sell-business" data-biz="${escHtml(biz.id)}">Sell ${escHtml(biz.name)} now (about ${aboutMoney(Math.max(0, valuation - (Number(biz.debtLocal) || 0)), getBookCurrency() || S.country)} after unpaid bills, before capital gains tax on the gain over what you put in, modelled)</button></div>
  </details>`;
}
