import{keepCapitalCurrent}from'../data/businessValuation.js';
import{varianceFor}from'../data/seasonCalendar.js';
import{mishapsFor}from'../data/shopMishaps.js';
import{settleCustomers}from'./companyCustomers.js';
import{settleCompliance}from'./companyCompliance.js';
import{settleBusinessInsuranceClaim}from'./insuranceCompletion.js';
import{settleCompetitionMonth}from'./companyCompetition.js';
import{applyReceivables,receivablesDemandFactor}from'./companyReceivables.js';
import{computeCompanyMonth}from './companyLifecycle.js';
import{computeTechMonth}from './techStartup.js';
import{createBusiness,launchPreviewState,registerLaunchQuote,registerMonthRunner,evaluateBusinessLaunchLight,licensedHandsCap,migrateBusinesses,memoisedPricing}from './businessEngine.js';
import{tickBusinessSafety,robberyRisk}from './businessSafety.js';
import{businessCostTotal}from './businessCostLines.js';
import{vatQuote}from './taxDepth.js'; /* Weak29-A */
import{tradeGrossMarginV840}from'../data/ventureCatalog.js';
import{OVERHEAD,businessOverheads}from './businessOverheads.js';
import{worldEventEffects}from './worldEvents.js';
import{settlesFromCatalog,catalogItemIds,shelfValueLocal,shelfAddStock,shelfUnitCost,counterRolesFor}from './businessCatalog.js';
import{improvementLevers}from './businessImprovements.js';
import{productLevers}from './businessProducts.js';
/* ============================================================================
   v2.14 — ONE monthly P&L for a business, with everything folded in.
   computeBusinessMonth (businessEngine.js) stays the BASE P&L — it must
   stay base-only, because the worker verify scripts measure against it
   (W3's promised-vs-actual test calls it, then folds manually; W5's
   reinvest test consumes the boost manually). This wrapper is the only
   place the monthly settlement gets its numbers from, so the ledger,
   the business card (lastPL) and the history all see the SAME folded
   numbers — never base in one place and folded in another.

   Fold order (each step is documented where it comes from):
   1. Manager morale moves the team BEFORE the base P&L — exactly the
      way W2's simMonth measures it (moraleDelta applied to staff, then
      the P&L's teamMoraleFactor reads the shifted morale).
   2. Base P&L — manager wage (pl.manager) and the unmanaged
      multiplier are already inside; the wave uses the pre-verdict
      repeat rate (W3: the P&L wave must run before this month's critic /
      competition verdict lands).
   3. Manager skill/policy multiplier on revenue (W2).
   4. Policy variance — ONE extra rand draw, same pattern as W2's
      measurement. Skipped entirely when variance is 0 (no manager),
      so the rng stream is untouched for managerless businesses and
      old test traces are unaffected.
   5. Growth reinvestment is a real cost (W2's costDelta = wage +
      reinvestment; the wage is already pl.manager, so ONLY the
      reinvestment part is added here — adding costDelta whole would
      charge the salary twice).
   6. Per-industry decisions (W3's fold: revenueMult first, then
      deltas; recomputes profit/tax/net).
   7. Franchise royalties are a revenue line (W5).
   8. Reinvest boost (W5): next month's revenue ×boost, one month
      only — consumed here, so a second call in the same month finds
      nothing left to consume.
   9. Harvest cash-out (W2): real money taken out of the business's
      capital — the business is milked, so its capital (and therefore
      its valuation) falls by the same amount. Capped at the capital
      left: you cannot take out more than the business is worth. The
      settlement posts pl.harvestOut as its own income line.
   9.5. v2.17 W2 — the supply chain: buying in bulk cuts the BASE
      other-costs line (captured right after the base P&L, before
      decisions/shocks add to it) for every member of a group, by the
      group's bulk discount. No group -> no discount, nothing changes.
   9.6. v2.17 W2 — group costs, parent only: the head office and the
      regional manager's wage are real P&L lines the parent pays; the
      branches pay nothing for them, they just gain.
   9.7. v2.17 W2 — monthEffects (the W3/W4 contract): biz.monthEffects
      is a plain object stamped by role/operation actions during the
      month. Application order — base revenue (fully folded through
      steps 2–9.6) x revenueMult + revenueAdd; costs += costAdd (into
      pl.other, so the breakdown stays honest); repeatRate +=
      repeatRateDelta in the ONE place W1 established (after the final
      net identity, below); morale += moraleDelta on the staff;
      notes appended to the P&L breakdown. Read once at the top, so a
      second fold call in the same month shows the same effect; the
      object itself is cleared after the month settles (step 11), so
      an effect never lands twice.
   3.5. v2.17 W2 — brand + regional manager move revenue: the fully
      folded revenue so far x brandRevenueMult x regionalManagerMult.
      A new business's brand is exactly 1,000, so its brand mult is
      exactly 1.00 and nothing changes for it; a group has no regional
      manager until it breaks out, so its mult is 1.00 too.
   3.6. v2.17 W2 — the market can turn: one hash roll a month, only
      from the business's second settled month (a new business's first
      month is its opening, and the old exact fold tests measure that
      month). The roll is a hash of (business id, month) — it draws
      nothing from the shared rng stream, so it never shifts the wave
      sequence other systems measure. Under 1.5% a severe month
      (revenue x0.50, something breaks: +25% of monthlyCost); under
      7.5% a slump starts (3 months at revenue x0.75). Guarded like
      the other state-changing bits, so a second call in the same
      month never re-rolls it.
   10. Final identity: profit = revenue − costs; tax from the
      country's own brackets on the folded profit; net = profit − tax.
      The folded pl is the SAME object computeBusinessMonth stored as
      lastPL / history, so the card and the history show folded numbers.
   11. v2.17 W2 — the outcome, once a month (guarded): retained
      earnings += net (months of losses eat the capital — equity =
      capitalInvested + retainedEarnings); brand value moves with the
      month (applyBrandMonth); a losing month wears the team down
      (morale −3 each, managed businesses only — unmanaged ones already
      lose 6 to the unmanaged decay); a business meeting all five
      breakout conditions becomes a group; distress warnings, then
      death (checkDistressAndDeath) — a dead business settles a zero
      P&L from then on (the early return at the top), so the
      settlement never posts for it again.

   State-changing bits (morale, harvest capital) are guarded by
   biz._monthlyFoldMonth so a second call in the same month never
   applies them twice.
   ========================================================================== */

import { rand, clamp } from '../core/rng.js';
import { recordJournal } from '../core/schema.js';
import { FOOTFALL_TRADES } from '../data/ventureCatalog.js';
import { formatMoney, aboutMoney } from '../data/countries.js';
import { applySupplierMonth, chosenSupplier, inputForItem, catalogSupplierLine } from './businessSuppliers.js';
import { computeBusinessMonth, computeBusinessTax, businessMonthIndex, buyShelfFromMonth, shelfMonthFactsV784 } from './businessEngine.js';
import { companyDemandSwing } from './companyDemandSwing.js';
import { applyManagerEffects, managerShortlist } from './businessManager.js';
import { applyDecisionEffects, foldDecisionEffectsIntoPL } from './businessDecisions.js';
import { applyOperationsEffects } from './businessOperations.js';
import { franchiseIncome, reinvestBoost, consumeReinvestBoost } from './businessExits.js';
import { applyStaffSavingsFold } from './businessMonthEffects.js';
import { openingRampShare } from './companyDemandChain.js';
import { businessIsManaged, unmanagedRevenueMult } from './businessCapacity.js';
import {
  ensureGrowthState, brandRevenueMult, regionalManagerRevenueMult, regionalManagerWage,
  headOfficeCost, supplyChainDiscount, groupBrandValue, applyBrandMonth,
  applyMarketShock, checkDistressAndDeath, breakoutCheck, formGroup, readMonthEffects,
  LOSING_MONTH_MORALE_DROP
} from './businessGrowth.js';

function computeBusinessMonthOperating(S, biz, opts = {}) {
  /* v861 - A QUOTE HOLDS OUT EVERY RANDOM EVENT, NOT JUST THE ROBBERY. A state marked as a quote settles with no theft and no
     variance, so a figure a player is asked to decide on is the same figure whichever clone it was computed from. A real
     settled month is never marked, so it still draws both. */
  if(S&&S.quoteMode&&!opts.varianceOff)opts={...opts,varianceOff:true};
  if (!biz) return null;
  const monthIdx = businessMonthIndex(S);
  const alreadyFoldedThisMonth = biz._monthlyFoldMonth === monthIdx;
  ensureGrowthState(S, biz);
  /* v2.17 W2 — a dead business settles nothing any more: a zero P&L,
     so the settlement posts no lines for it (addIncome ignores 0) and
     the miss/debt chain never touches it again. */
  if (biz.dead) {
    const deadPl = {
      year: S.year, month: S.month, name: biz.name, typeId: biz.typeId,
      revenue: 0, rent: 0, wages: 0, other: 0, remote: 0, manager: 0, costs: 0, profit: 0, tax: 0,
      taxLabel: 'No tax, the business is closed', net: 0, wave: 0, dead: true,
      repeatRate: Number((Number(biz.repeatRate ?? 0.5)).toFixed(3))
    };
    biz.lastPL = deadPl;
    return deadPl;
  }
  const taxFor = (Sx, profit) => computeBusinessTax(Sx, profit, biz.country || S.country, biz.figuresCurrency || biz.country || S.country);
  /* THE DELIVERY. Once a month, from the supplier the business actually buys on: a missed delivery halves what that
     input has on the shelf, and the supplier is named on the month. Rolled once per month and stamped, so a preview or a
     second read of the same month cannot roll it twice. */
  {
    const stamp = S.year * 12 + S.month;
    if (biz.supplierMonthStamp !== stamp) {
      let itemIds = null;
      try { itemIds = catalogItemIds(biz.typeId) || null; } catch (e) { itemIds = null; }
      const res = applySupplierMonth(S, biz, null, itemIds, { off: Array.isArray(opts.varianceOff) ? opts.varianceOff : [] });
      biz.supplierMonthStamp = stamp;
      biz.supplierNotes = res.notes || [];
      /* v615 - A MISSED DELIVERY IS A CAUSE WITH A NUMBER, like the rest: it already names the supplier and the units, and now
         it can also say what it cost, measured by replaying the month with the miss switched off. */
      if (res.misses && res.misses.length && opts.mishaps && Array.isArray(opts.mishaps.causes)) {
        opts.mishaps.causes.push({ id: 'late_delivery', label: `${res.misses[0].supplierName} missed a delivery this month.`, measure: 'takings', always: true });
      }
    }
  }
  if(biz.enterprise)return computeCompanyMonth(S,biz,taxFor,businessIsManaged(S,biz),(opts.worldRevenueMult||1)*companyDemandSwing(S,biz));
  if(biz.tech)return computeTechMonth(S,biz,taxFor,businessIsManaged(S,biz),(opts.worldRevenueMult||1)*companyDemandSwing(S,biz));
  /* v2.17 merge — W4's settlement-resolved operations effects (stock
     deliveries, prices, stock on hand) merge into biz.monthEffects
     BEFORE the snapshot below, so the fold at step 5.5 reads them
     exactly once together with the action-stamped effects. Calling
     foldMonthEffectsIntoPL here as well would apply them twice, so
     it is deliberately NOT called — step 5.5 is the one application.
     opts.ops (e.g. { forceDelivery }) rides through to
     applyOperationsEffects for deterministic testing; real play
     never sets it. */
  applyOperationsEffects(S, biz, opts.ops || {});
  /* v2.17 W2 — the monthEffects for this month, read once up front. */
  const me = readMonthEffects(biz);
  /* v643 - A SIGNED BIG CLIENT IS A STANDING LEVER THE MONTH READS, NOT A WRITTEN FIELD. The card used to write monthlyRev, which a catalogue shop's settled month never reads, so the promise paid nothing (measured: promise 154,297, settled change -953). The lever is a multiplier on the takings the month already builds, for the signed term only, read from the state alone so a month replayed gives the same answer. */
  { const sc = biz.standingClient, idxNow = S.year * 12 + S.month;
    if (sc && Number(sc.mult) > 0 && idxNow >= Number(sc.fromIdx) && idxNow <= Number(sc.untilIdx)) { me.revenueMult *= Number(sc.mult); me.contractMult = Number(sc.mult); } }

  /* 1. Manager morale moves the team before the base P&L. */
  const mfx = applyManagerEffects(S, biz);
  if (mfx.moraleDelta !== 0 && !alreadyFoldedThisMonth) {
    for (const e of (biz.staff || [])) {
      e.morale = clamp(Math.round(Number(e.morale) || 0) + mfx.moraleDelta, 5, 100);
    }
  }

  /* 2. Base P&L. v557 - A CATALOGUE BUSINESS BUYS VISITORS, NOT TAKINGS. The marketing and role money that used to be
     added straight onto the takings line now goes in as demand before the chain settles: a flyer brings more people
     through the door, and the items they buy make the takings. The month's revenue is then exactly the sum of its item
     lines, which is the only version of it that can be checked. */
  const catalogueBiz = settlesFromCatalog(biz.typeId);
  /* v558 - A DECISION IS A LEVER ON THE DOOR, SO IT HAS TO LAND BEFORE THE CHAIN SETTLES. The month's slices are read
     once, here, and their levers ride into the settlement; the fold at step 6 then only charges their costs, because
     the revenue they used to promise is now more people, a bigger basket or a higher share through the same door.
     Cached per month so a second read of the same month (a preview, a card) cannot apply them twice or lose them. */
  const monthIdxNow = businessMonthIndex(S);
  let effPre = null;
  if (catalogueBiz) {
    if (biz._chainLevers && biz._chainLevers.monthIdx === monthIdxNow && biz._chainLevers.eff) effPre = biz._chainLevers.eff;
    else { effPre = applyDecisionEffects(S, biz); biz._chainLevers = { monthIdx: monthIdxNow, eff: effPre }; }
  }
  /* v560 - A CATALOGUE SHOP'S TAKINGS ARE ITS ITEM LINES, so a multiplier on the takings total is thrown away by
     step 9.4, which recomputes that total from the goods sold. The manager's skill and the reinvestment are therefore
     spent on the door, with the rest of the month's money: more people through it, more goods sold. For every other
     venture the multiplier stays where it was, on the takings line. */
  const boostPre = consumeReinvestBoost(S, biz);
  const managerDemandMult = (Number(mfx.revenueMult) || 1) * (catalogueBiz ? boostPre : 1);
  const leversPre = (effPre && effPre.levers) || {};
  /* v560 - THE UNMANAGED PENALTY GOES TO THE SAME HOOK. A shop with nobody running it loses trade month by month,
     down to 55 in every 100. On a catalogue shop that multiplier was dying on the capped conversion too, so being
     unmanaged cost nothing and saved the wage, which is why no manager could ever pay for himself. It now cuts the
     people on the street, where this shop's trade is actually decided. */
  const unmanagedMult = businessIsManaged(S, biz) ? 1 : unmanagedRevenueMult(biz);
  /* Weak19-A - A PAID UPGRADE IS A STANDING LEVER, NOT A WRITTEN FIELD.
     Sell-more levels and launched products used to write monthlyRev,
     which a catalogue shop's month overwrites: measured identical
     settled takings after paying 22,266-206,250. Their demand share
     rides the door here; legacy shops keep the monthlyRev write their
     month reads, so they never get the lift twice. The running-cost
     share lands on other costs below, named on the month. */
  const standingLevers = (() => { const a = improvementLevers(biz), b = productLevers(biz); return { demandShare: a.demandShare + b.demandShare, costShare: a.costShare + b.costShare, rebrandShare: a.rebrandShare || 0 }; })();
  /* Weak24-B: trade terms win modelled orders on every engine. The
     enterprise, tech and company-catalogue months read
     receivablesDemandFactor; the legacy month never did, so a legacy
     shop on net60 billed half its sales late and took the bad debt
     for a +7% demand lift that settled as exactly nothing (consulting,
     car wash, cafe and salon all earned the control month to the
     pound). Catalogue legacy shops get it on the door with the other
     demand shares, capacity still caps what is served; other legacy
     trades get it on their own takings at step 3.5, before the hands,
     floor and district caps, so a ceiling still throws it away. */
  const receivablesFactor = receivablesDemandFactor(biz);
  const chainLevers = catalogueBiz
    ? { ...leversPre, footfallShare: (Number(leversPre.footfallShare) || 0) + (managerDemandMult - 1) + (unmanagedMult - 1) + (Number(me.footfallShare) || 0) + standingLevers.demandShare + standingLevers.rebrandShare + (receivablesFactor - 1), serviceShare: standingLevers.demandShare + standingLevers.rebrandShare }
    : leversPre;
  /* v614 - the cause the screen line is priced against has to reach the engine, or the replay is the month it is meant to
     be compared with and every line comes back zero. */
  const varianceOff = opts.varianceOff || null;
  /* v838 - THE BASE P&L IS ASKED FOR WITHOUT THE STAFF SAVINGS FOLD: this month folds it itself, once, below */
  const pl = computeBusinessMonth(S, biz, catalogueBiz ? { staffFold: false, worldRevenueMult: Number(opts.worldRevenueMult) || 1, demandBoost: { mult: Number(me.revenueMult) || 1, add: Number(me.revenueAdd) || 0, contract: Number(me.contractMult) || 1 }, chainLevers, unmanagedInDemand: true, varianceOff, mishaps: opts.mishaps || null } : { staffFold: false, varianceOff, mishaps: opts.mishaps || null });
  /* v594 - THE SUPPLIER LINES GO ON THE MONTH AFTER THE MONTH EXISTS. They were written two lines above the const that
     creates it, so `pl` was in its temporal dead zone: on any save where a supplier had missed a delivery the note array
     was not empty, the line ran, and the whole month fold threw "Cannot access 'pl' before initialization". That took out
     the month advance and the launch card together, because both come through this fold. */
  if (biz.supplierNotes && biz.supplierNotes.length) pl.supplierNotes = [...biz.supplierNotes];
  /* WHO HE BUYS FROM, ON THE MONTH. One short line, so the money tab can say it without a hunt. */
  try { const line = catalogSupplierLine(biz, catalogItemIds(biz.typeId)); if (line) pl.supplierLine = line; } catch (e) {}
  /* v891 - THE ROBBERY IS CHARGED ON THE TAKINGS THE SHOP MADE, not on biz.monthlyRev (its reference month): the shop took
     471,797 and paid a robbery loss on 1,906,250. pl.revenue is final by here, so it is the base. */
  const safeguards=tickBusinessSafety(S,biz,{...(S&&S.quoteMode?{forceTheft:false}:{}), monthRevenue: pl.revenue});pl.revenue=Math.round(pl.revenue*safeguards.revMult);pl.other+=safeguards.cost;pl.costs+=safeguards.cost;pl.safetyCost=safeguards.cost;pl.safetyNotes=safeguards.notes;
  /* v2.17 W2 — the BASE other-costs line, captured before decisions
     (step 6), shocks (step 3.6) or monthEffects (step 5.5) add to it:
     the supply-chain discount (step 9.5) cuts only this line, never a
     decision's cost or a breakdown. */
  /* v568 - WHAT THE SERVICES HE RUNS COST THIS MONTH, AS ITS OWN LINE. The decisions' monthly cost (a delivery service, a
     wholesale run, the spoilage measures' saving) landed inside "other" with no name, so the cost rows did not add up to the
     costs line: 651 of a 17,171 month had no row on the screen. It is named here so every pound of the month has one. */
  pl.decisionCost = Math.round(Number(effPre && effPre.costDelta) || 0);
  const otherBase = Number(pl.other) || 0;

  /* v2.15 W4 — world events move business revenue: the one multiplier
     input (opts.worldRevenueMult, 1 when nothing is active). It lands on
     revenue here, before the manager/decision folds, so the final net
     identity in step 10 still holds exactly. */
  const worldMult = Number(opts.worldRevenueMult) || 1;
  /* v222 - A CRISIS CUTS THE PEOPLE WHO WALK THROUGH THE DOOR, NOT THE PRICE OF WHAT THEY BUY (design call). A catalogue shop's
     takings are what its item lines sold, and those are bounded by the door's demand, so the world multiplier is applied to that
     demand inside the engine (computeBusinessMonth, opts.worldRevenueMult) and the sold lines follow. Multiplying the takings here
     as well would be a hidden price change that disagrees with the price on the shelf; the old multiplier was overwritten anyway
     when takings were set to the sold lines (v558), which is why a crisis stopped costing a shop anything. */
  if (worldMult !== 1) {
    if (!catalogueBiz) pl.revenue = Math.round(pl.revenue * worldMult);
    pl.worldEventRevenueMult = worldMult;
  }

  /* 3. Manager skill/policy multiplier. */
  if (mfx.revenueMult !== 1 && !catalogueBiz) pl.revenue = Math.round(pl.revenue * mfx.revenueMult);

  /* 3.1 v557 - A MOVE LOSES THE MONTH'S TRADE. A shop that changed address this month serves nobody while it is being
     fitted out; its rent and wages still run. One read per month, recorded on the P&L, so the card can say why. */
  {
    const p = biz.premises;
    const idx = S.year * 12 + S.month;
    if (p && p.kind !== 'home' && Number(p.moveMonthIdx) === idx && biz._moveLostApplied !== idx) {
      biz._moveLostApplied = idx;
      /* v844 - THE FIT-OUT IS DAYS, NOT THE WHOLE MONTH. Parent ruling, 7 Dec 2026: ten days shut for a move on the same
         street, twenty for a different one, and the lost trade is the share of the month those days represent. The month used
         to be zeroed outright, so a 500 m2 and a 750 m2 move both settled the same nothing and the shop closed on a rent it
         had never been given a chance to earn. No move zeroes a month again. */
      const fitDays = Math.max(0, Math.min(30, Math.round(Number(p.fitOutDays) || 20)));
      const fitShare = Math.min(1, fitDays / 30.4);
      pl.moveLostTrade = true;
      pl.revenueBeforeMove = pl.revenue;
      pl.fitOutDays = fitDays;
      pl.fitOutShare = Number(fitShare.toFixed(4));
      /* ONE APPLICATION, NEVER TWO: a catalogue trade has already scaled its own month, item lines, goods and shelf in the
         engine's move block, so this rule only scales a trade that carries no item lines of its own. */
      if (!(Array.isArray(pl.items) && pl.items.length)) pl.revenue = Math.round(Number(pl.revenue) * (1 - fitShare));
    }
  }

  /* 3.5. v2.17 W2 — brand + regional manager move revenue. A new
     business's brand is exactly 1,000 (mult 1.00); no group means no
     regional manager (mult 1.00). Recorded on the P&L so the card can
     say what the name is worth. */
  const brandMult = brandRevenueMult(S, biz);
  const regionalMult = regionalManagerRevenueMult(S, biz);
  if (brandMult !== 1 || regionalMult !== 1) {
    pl.revenue = Math.round(pl.revenue * brandMult * regionalMult);
  }
  if (!catalogueBiz && receivablesFactor !== 1) pl.revenue = Math.round(pl.revenue * receivablesFactor);
  pl.receivablesDemandFactor = receivablesFactor;
  pl.brandRevenueMult = Number(brandMult.toFixed(4));
  pl.regionalManagerMult = Number(regionalMult.toFixed(4));
  pl.groupBrandValue = groupBrandValue(S, biz);

  /* 3.6. v2.17 W2 — the market can turn (guarded: one roll a month). */
  if (!alreadyFoldedThisMonth) {
    applyMarketShock(S, biz, pl);
  }

  /* 4. Policy variance — skipped when 0 (no manager), rng untouched. */
  if (mfx.revenueVariance > 0 && !catalogueBiz) {
    pl.revenue = Math.round(pl.revenue * (1 + (rand(S) - 0.5) * 2 * mfx.revenueVariance));
  }

  /* 5. Growth reinvestment is a cost (wage already in pl.manager). */
  /* v572 - THE REINVESTMENT IS 8% OF THE TAKINGS PRINTED BESIDE IT. It was 8% of the stored trailing revenue, so a shop
     fitted out at a new address, which served nobody, still paid to bring people through a door that was shut. It is set
     further down, on the settled takings, so the row and the percentage agree; nothing is charged here. */

  /* 5.5. v2.17 W2 — monthEffects (W3/W4 contract), here — on the
     business's OWN takings, BEFORE the decision fold (step 6) and
     the reinvest boost (step 8): revenue x revenueMult + revenueAdd;
     costs += costAdd (into pl.other, so the breakdown stays honest);
     notes onto the P&L breakdown. repeatRateDelta and moraleDelta
     land in their own guarded places below (step 10's repeat block,
     step 11). Absent monthEffects = all defaults = no change at all.
     ORDER MATTERS (v2.17 merge fix): the role effects describe what
     the staff did for the business's own sales, so they must land
     before a decision's promised flat amount and before the boost —
     applied after them, the role multiplier scaled the promise (a
     promised +66,996 settled as +67,238) and the flat role add broke
     the reinvest ×1.25 ratio (1.2593). */
  /* v554 — A ROLE'S MONEY IS A SHARE OF THE MONTH'S OWN TAKINGS. The role effects are stamped with the base they were
     priced on (biz.monthlyRev); a catalogue business no longer settles on that base, so the role part is re-priced on
     the takings this month really made. Anything else stamped into the same object (a delivery, overtime, marketing)
     is real money and lands exactly as it was stamped. */
  const roleBase = Number(me._roleBase) || 0;
  const roleScale = roleBase > 0 && Number(pl.revenue) > 0 ? Number(pl.revenue) / roleBase : 1;
  const meRevAdd = (Number(me.revenueAdd) || 0) - (Number(me._roleRevAdd) || 0) + Math.round((Number(me._roleRevAdd) || 0) * roleScale);
  const meCostAdd = (Number(me.costAdd) || 0) - (Number(me._roleCostAdd) || 0) + Math.round((Number(me._roleCostAdd) || 0) * roleScale);
  if (!catalogueBiz && me.revenueMult !== 1) pl.revenue = Math.round(pl.revenue * me.revenueMult);
  if (!catalogueBiz && meRevAdd !== 0) pl.revenue = Math.max(0, Math.round(pl.revenue + meRevAdd));
  if (!catalogueBiz) { pl.staffRevenueAdd = Math.round(meRevAdd); pl.staffCostAdd = Math.round(meCostAdd); }
  if (catalogueBiz) pl.demandBoostApplied = { mult: Number(me.revenueMult) || 1, add: Math.round(Number(me.revenueAdd) || 0) };
  /* v838 - THE FOLD IS ONE FUNCTION NOW (businessMonthEffects.js), so the preview month in businessEngine charges the same
     saving this month does instead of showing a worse month than the one the player is charged. The reasoning that used to
     live here - a negative costAdd is its own Staff savings line and never a floor on other, and v775's recorded-total case
     writes no line at all - is documented there, once. */
  applyStaffSavingsFold(biz, pl, me);
  /* Weak9-B: what the month-effects fold put INTO other costs, named so
     the rebuilds below (floor cap, recorded total) cannot silently
     wipe it — a fruit stall's 204,000 stock delivery printed its note
     and charged nothing because the floor-cap rebuild replaced other. */
  pl.monthEffectCostInOther = Math.max(0, (Number(me.costAdd) || 0) - (Number(me._roleCostAdd) || 0))
    + Math.max(0, Math.round((Number(me._roleCostAdd) || 0) * roleScale));
  if (me.notes.length > 0) {
    pl.monthEffectNotes = [...(pl.monthEffectNotes || []), ...me.notes];
    pl.monthEffectsApplied = true;
  } else if (me.revenueMult !== 1 || me.revenueAdd !== 0 || me.costAdd !== 0 || me.repeatRateDelta !== 0 || me.moraleDelta !== 0) {
    pl.monthEffectsApplied = true;
  }

  /* 6. Per-industry decisions (W3's fold, in place). A catalogue shop already read them before its chain settled, so
     this fold only charges what the decisions cost; everything else they do is on the door. */
  const eff = effPre || applyDecisionEffects(S, biz);
  foldDecisionEffectsIntoPL(S, pl, eff, taxFor);
  /* what each slice changes, in the model's own words, kept on the month so the card can print it */
  if (eff && Array.isArray(eff.notes) && eff.notes.length) pl.decisionNotes = [...(pl.decisionNotes || []), ...eff.notes];
  /* v559 - the card prints a lever and its figure, never the sentence beside it */
  if (eff && Array.isArray(eff.figures) && eff.figures.length) pl.decisionFigures = [...(pl.decisionFigures || []), ...eff.figures];

  /* 7. Franchise royalties are revenue. */
  const fr = franchiseIncome(S, biz);
  if (fr > 0) {
    pl.revenue += fr;
    pl.franchise = fr;
  }

  /* 8. Reinvest boost — consumed here, one month only. */
  const boost = boostPre;
  if (boost !== 1) {
    if (!catalogueBiz) pl.revenue = Math.round(pl.revenue * boost);
    pl.reinvestBoost = boost;
  }

  /* v554 — THE VOLUME COST IS DELETED as a design decision, and it is not to be replaced with a cousin.
     It charged 85% of the whole other-cost bill again for every multiple of the business's own assumed takings,
     up to three times over, so a shop that sold well was billed for selling well: a cafe taking 622,674 against a
     stored 18,100 base paid 382,186 for the privilege, which is what turned a real profit into 3,811. A shop's costs
     are rent, wages and the goods it bought; goods already scale with the units sold and are already charged, and
     nothing else in a real shop gets dearer per pound of sales. If overtime, waste or shrinkage is ever worth
     modelling it goes in as its own named line with a stated rate on the card, never as a percentage of takings and
     never against a cap that turns a good month into a disaster. */

  /* 9. Harvest cash-out comes out of the business's capital. */
  if (mfx.harvestCashOut > 0 && !alreadyFoldedThisMonth) {
    const paid = Math.min(mfx.harvestCashOut, Math.max(0, Math.round(Number(biz.capitalInvested) || 0)));
    if (paid > 0) {
      pl.harvestOut = paid;
      biz.capitalInvested = Math.max(0, Math.round((Number(biz.capitalInvested) || 0) - paid));
    }
  }

  /* 9.5. v2.17 W2 — the supply chain: buying in bulk cuts the base
     other-costs line for every member of a group. No group, no
     discount. The saving is its own P&L line. */
  const bulkDiscount = supplyChainDiscount(S, biz);
  if (bulkDiscount > 0 && otherBase > 0) {
    const saving = Math.round(otherBase * bulkDiscount);
    if (saving > 0) {
      /* v2.20 I3 — the saving is its own subtractive line
         (pl.supplyChainSaving, rendered on the card), NOT a cut to
         pl.other: the old code cut other AND showed no saving row, so
         the saving was invisible; cutting other while ALSO rendering
         the row would double-count it (costs would sit 684 above the
         visible rows). Other stays the real other-costs bill; costs
         fall by the saving, and the identity holds exactly. No floor
         anywhere (the old max(0, …) on both lines could push costs
         below the visible rows when other was already small). */
      pl.costs = (Number(pl.costs) || 0) - saving;
      pl.supplyChainSaving = saving;
      pl.supplyChainDiscount = bulkDiscount;
      /* The base supplies bill the discount was applied to, captured
         before spoilage replacement stock landed in other. Exposed so
         the W2 suite can measure the cut exactly (and for a future
         card tooltip). Not a cost line; the identity is unchanged. */
      pl.supplyChainBase = otherBase;
    }
  }

  /* 9.6. v2.17 W2 — group costs, parent only: the head office and the
     regional manager's wage are real P&L lines. Branches pay nothing
     for them — their parent pays, and they gain the effect. */
  if (biz.group && !biz.isBranch) {
    const hoCost = headOfficeCost(S, biz);
    const rmWage = regionalManagerWage(S, biz);
    if (hoCost > 0) {
      pl.headOffice = hoCost;
      pl.costs += hoCost;
    }
    if (rmWage > 0) {
      pl.regionalManager = rmWage;
      pl.costs += rmWage;
    }
  }

  /* 9.7. (moved) — monthEffects now land at step 5.5, on the
     business's own takings before the decision fold and the reinvest
     boost; see the note there. Nothing applies here any more. */

  /* 10. Final identity on the folded numbers. v2.20 I3 — the total
     alone is clamped at 0: no component is ever floored, so costs stay
     exactly the sum of the rows the card shows. (A negative total
     would need savings larger than every cost line together; the clamp
     is a safety net for that absurd case, not a rounding rule.) */
  /* v515: the district's ceiling is applied to the FINAL takings, after every other multiplier, so nothing a decision,
     an ad or a shock does can lift a cafe past what its district spends. The item rows are scaled with it, so the
     products card still adds up to the sales line. */
  if (pl.districtCeiling && pl.revenue > pl.districtCeiling.ceiling) {
    const f = pl.districtCeiling.ceiling / pl.revenue;
    pl.districtCeiling.limited = true;
    pl.districtCeiling.beforeCeiling = pl.revenue;
    pl.revenue = pl.districtCeiling.ceiling;
    if (Array.isArray(pl.items)) for (const it of pl.items) { for (const k of ['units', 'revenue']) if (Number.isFinite(Number(it[k]))) it[k] = it[k] * f; }
  } else if (pl.districtCeiling) pl.districtCeiling.limited = false;
  if (pl.districtCeiling && pl.districtCeiling.pool > 0) pl.districtCeiling.shareOfPool = pl.revenue / pl.districtCeiling.pool;
  /* v891 - THE ROBBERY IS PRICED ON THE TAKINGS THE SHOP SETTLED AT. Step 3 charged it on the takings as they stood before the
     role add, the ceiling and the reinvest lift, so the month charged 19,548 where the card promised 22,481 for the same shop:
     one quantity, two numbers. It is re-priced here, once every lift has landed, and the delta goes to other so the row set
     still adds to the month. */
  if (Number(pl.safetyCost) > 0 && biz.safetyEffect && biz.safetyEffect.theft) {
    const settledLoss = robberyRisk(biz, pl.revenue).loss;
    const delta = settledLoss - Number(pl.safetyCost);
    if (delta !== 0) { pl.safetyCost = settledLoss; pl.other = (Number(pl.other) || 0) + delta; pl.costs = (Number(pl.costs) || 0) + delta; }
  }
  /* v558 - NOTHING IS SOLD THAT DID NOT WALK THROUGH THE DOOR. v557 stretched the item lines to whatever money the
     month had added after the chain settled (a decision's promise, the reinvest boost, a brand multiplier), so 1,300
     door units became 22,556 and the goods they "used" were 23,633 against takings the door never made. The item lines
     are the takings now: the door decides how many people come in, what they buy decides the lines, and money that was
     promised on takings this door cannot reach is recorded as promised, not sold. Nothing is stretched, so the seven
     lines always add to the takings to the pound and the goods they cost are the goods that were sold. */
  if (catalogueBiz && Array.isArray(pl.items) && pl.items.length) {
    /* a shop that changed address this month serves nobody while it is fitted out: no items, no goods. Step 3.1 has
       already zeroed the takings line, and the item lines have to go with it, while the rent and wages still run. */
    if (pl.moveLostTrade) {
      /* v844 - the item lines keep the days' trade, not nothing: the shop sold what the open days could serve */
      const keep = 1 - (Number(pl.fitOutShare) || 0);
      for (const it of pl.items) {
        it.units = Math.round((Number(it.units) || 0) * keep);
        it.revenue = Math.round((Number(it.revenue) || 0) * keep);
        it.cogs = Math.round((Number(it.cogs) || 0) * keep);
      }
    }
    /* v840 - A DISCOUNTER BUYS ON ITS TRADE'S TERMS, NOT THE CATALOGUE'S LIST COSTS. Parent ruling, 7 Dec 2026: goods to 82.5
       per cent of takings. The retail catalogue's eight household items are priced at a 65.1 per cent goods share; BIM 2024
       files gross profit TL 90,817m on sales TL 519,567m, a 17.5 per cent gross margin. The item cost is set here, before the
       till test and before the goods line is summed, so the item lines, the Goods row, the cash the till needs and the cost
       total all read one number. OPEN: the shelf is still bought at the catalogue's list cost, so the difference between the
       two reads as the trade's buying terms; it closes when the catalogue's own costs are re-sourced for Egypt, which is a
       separate job. https://english.bim.com.tr/AnnualReports/2024/2024%20TSRS%20Compliant%20Integrated%20Annual%20Report.pdf */
    const gmRowV840 = tradeGrossMarginV840(biz.typeId);
    if (gmRowV840) for (const it of pl.items) {
      const price = Number(it.price) || 0;
      if (!(price > 0)) continue;
      it.unitCost = Math.round(price * (1 - gmRowV840.margin) * 1000) / 1000;
      it.cogs = Math.round(it.unitCost * (Number(it.units) || 0));
    }
    /* v558 - A SHOP THAT CANNOT PAY FOR ITS GOODS CANNOT SELL THEM. A catalogue shop buys its inputs as it sells, so the
       till has to cover the goods before the goods go out of the door. When the cash on hand cannot cover the month's
       goods, the shop sells only what the cash can buy, and the month records the shortfall by name instead of charging
       a bill nobody could pay. The rent and the wages still run. */
    {
      const bill = Math.round(pl.items.reduce((n, i) => n + (Number(i.cogs) || 0), 0));
      const cash = Math.max(0, Number(S.money?.cash) || 0);
      if (bill > 0 && cash < bill) {
        const cover = cash / bill;
        const wanted = pl.items.map(i => Math.floor((Number(i.units) || 0) * cover));
        let short = Math.round(pl.items.reduce((n, i) => n + (Number(i.units) || 0) * cover, 0)) - wanted.reduce((n, x) => n + x, 0);
        const order = pl.items.map((i, idx) => ({ idx, frac: (Number(i.units) || 0) * cover - Math.floor((Number(i.units) || 0) * cover) })).sort((a, b) => b.frac - a.frac);
        for (const o of order) { if (short <= 0) break; wanted[o.idx] += 1; short--; }
        pl.items.forEach((it, idx) => {
          it.units = Math.max(0, wanted[idx]);
          it.revenue = Math.round((Number(it.price) || 0) * it.units);
          it.cogs = Math.round((Number(it.unitCost) || 0) * it.units);
        });
        pl.goodsShortfall = {
          needed: bill,
          cash,
          share: Math.round(cover * 100),
          note: `The till had ${Math.round(cash)} and the month's goods came to ${bill}, so the shop sold ${Math.round(cover * 100)} in every 100 of what it would have sold.`
        };
      }
    }
    const promised = Math.round(Number(pl.revenue) || 0);
    const soldItems = Math.round(pl.items.reduce((n, i) => n + (Number(i.revenue) || 0), 0));
    const soldGoods = Math.round(pl.items.reduce((n, i) => n + (Number(i.cogs) || 0), 0));
    if (promised !== soldItems) pl.demandPromised = promised;
    if (soldItems !== promised) pl.unsoldMoney = promised - soldItems;
    pl.revenue = soldItems;
    /* the goods that were sold are inside other costs, where the cost rows split them out again: move the goods line
       by the same amount so a shop pays for exactly the inputs its own item lines consumed */
    const wasGoods = Math.round(Number(pl.goods) || 0);
    if (soldGoods !== wasGoods) {
      pl.other = Math.max(0, (Number(pl.other) || 0) - wasGoods + soldGoods);
      pl.goods = soldGoods;
    }
    /* v558 - A SPOILAGE DECISION CUTS WHAT THE GOODS COST, not the takings. It comes off the goods line and off other
       costs together, so the rows still add to the costs line. */
    const goodsShare = Number(effPre && effPre.levers && effPre.levers.goodsShare) || 0;
    if (goodsShare > 0 && pl.goods > 0) {
      const cut = Math.min(pl.goods, Math.round(pl.goods * goodsShare));
      if (cut > 0) { pl.goods -= cut; pl.other = Math.max(0, (Number(pl.other) || 0) - cut); pl.goodsSaving = cut; }
    }
    /* v609 - THE UNITS THE MONTH COULD NOT SERVE NEVER LEFT THE SHOP. The catalogue takes its stock off the shelf and prices
       it, and only afterwards do the item lines get trimmed to what the shop could actually hand over. The trimmed units were
       already off the shelf, so they left the shop's books without being sold, spoiled or put back: on his roastery the shelf
       gave up 10,113 of stock while the money card charged 8,596, and 1,517 a month went missing with no row to name it. The
       difference goes back on the shelf, the shelf's value is read off the shelf again, and the draw the shop's cash is
       credited with is the same figure the card prints: the Goods row plus the Spoilage row, nothing else. */
    if (pl.shelfDraw && biz.shelfDrawnUnits && Array.isArray(pl.items) && pl.items.length) {
      let putBack = 0;
      for (const it of pl.items) {
        const drew = Math.max(0, Math.round(Number(biz.shelfDrawnUnits[it.id]) || 0));
        const sold = Math.max(0, Math.round(Number(it.units) || 0));
        /* v660 - SPOILED STOCK DOES NOT COME BACK. The draw is what sold PLUS what expired (businessEngine shelfDrawnUnits), so
           drew minus sold put the expired units straight back on the shelf after their cost had been written off as spoilage:
           a phantom shelf asset each month, counted again by Products and the shelf value. Only units that were drawn and
           neither sold nor expired (the ones the month could not serve) go back. */
        /* v671 RULING (parent, 4 Dec 2026): THIS RESTATEMENT IS FOR NEW LAUNCHES ONLY. A shop opened before v653 (no shelfV671 flag, as every
           shop on his save) keeps the old return, drew minus sold, so its shelf, its orders and its takings read exactly as they did
           on live (his Hawaa Specialty shelf would have gone 7,626 -> 6,469 in month 2). Open question for the owner, not decided. */
        /* v830 - RULED 10 Dec 2026: SPOILED STOCK NEVER COMES BACK, ON EVERY SHOP. The v671 restatement was for new launches
           only and left every older shop putting its rotted units back on the shelf, so the shelf grew every month and rotted
           again: on his roastery 12,986 units at the open of month one and 17,301 by month three. Spoilage is what a shop
           bought badly; it must not also be stock the shop gets back. */
        const extra = drew - sold - Math.max(0, Math.round(Number(it.expired) || 0));
        /* v612 - the units go back at the cost they left at, so putting them back cannot move the shelf's average */
        if (extra > 0) { shelfAddStock(S, biz, it.id, extra, shelfUnitCost(S, biz, it.id)); putBack += extra; }
      }
      if (putBack > 0) {
        biz.shelfValueLocal = shelfValueLocal(S, biz);
        pl.shelfPutBackUnits = putBack;
      }
      pl.shelfDraw = { goods: Math.round(Number(pl.goods) || 0), spoilage: Math.round(Number(pl.spoilage) || 0) };
      /* one journal line per shop, the first month the fix applies, with what it is worth to that shop a month */
      if (!biz.shelfNoteV660 && pl.shelfDraw.spoilage > 0) {
        biz.shelfNoteV660 = true;
        recordJournal(S, `${biz.name}: spoiled stock no longer returns to the shelf, so your orders now have to cover it. That is worth about ${aboutMoney(pl.shelfDraw.spoilage, biz.figuresCurrency || biz.country || S.country)} a month to this shop. The stock already on the shelf stays as it is.`, 'career');
      }
    }
    /* a slice that raises the conversion while the door already takes 30 in 100 changes nothing: say so plainly */
    if (pl.chain && pl.chain.conversionCapped && effPre && effPre.levers && effPre.levers.conversionShare > 0) {
      const names = (effPre.levers.slices || []).filter(x => x.lever === 'conversion').map(x => x.label);
      if (names.length) pl.conversionNote = `${names.join(', ')}: the door already takes 30 in 100 of the people who pass, so this adds nothing while the band is full.`;
    }
    /* the chain block the card prints counts what the shop actually sold (unitsMonth) against what the door brought
       buyers for (wantedUnits); the settlement above only ever trims, so the sold count is the ledger's own */
  }
  /* v554 — THE CARD MACHINE TAKES ITS SHARE OF WHAT WAS REALLY TAKEN. The overheads are computed in the base month,
     before a role's sales effect and a decision's promise have landed on the takings, so 2% of takings came out as 2%
     of a smaller number (626 where 2% of the settled 37,088 is 742). It is re-priced here on the final takings and the
     extra lands in other costs, so the line and the total move together. */
  {
    const fee = Array.isArray(pl.overheads) ? pl.overheads.find(o => o && o.id === 'cardFees') : null;
    if (fee && Number(pl.revenue) > 0) {
      const want = Math.round(Number(pl.revenue) * OVERHEAD.cardFees.rate);
      const delta = want - (Number(fee.amount) || 0);
      if (delta !== 0) {
        fee.amount = want;
        pl.other = Math.max(0, (Number(pl.other) || 0) + delta);
        pl.costs = Math.max(0, (Number(pl.costs) || 0) + delta);
      }
    }
  }
  /* v572 - the growth reinvestment, charged on the takings the month actually settled, so 8% of the printed figure is the
     printed figure. A month that served nobody reinvests nothing. */
  if (mfx.reinvestAmount > 0) pl.reinvest = Math.round(Math.max(0, Number(pl.revenue) || 0) * 0.08);
  /* v679 - THE STOCK LINE IS A SHARE OF THE TAKINGS THE MONTH ACTUALLY BOOKED. The settle prices it before the month's
     takings multipliers land (the safety line, the district ceiling, the manager), so the shop would pay 52.5% of its
     takings for stock while its own terms say 65.1%. It is set here, on the final takings, and other moves with it so the
     cost rows still add to the costs total.
     A catalogue month is exempt: it settles from its item ledger, so its goods line is the item rows summed, at the
     unit costs the shelf was bought and is carried at. Re-pricing it from stockShare booked a second, different cost
     for the same stock (cafe: items 8,332, goods line 13,523 on the same month), because stockShare reads the
     catalogue's current unit costs while the shelf carries the legacy ones. One month, one cost for its stock. */
  if (!catalogueBiz && Number(pl.stockShare) > 0) {
    const want = Math.max(0, Math.round((Number(pl.revenue) || 0) * Number(pl.stockShare)));
    const had = Math.max(0, Math.round(Number(pl.goods) || 0));
    if (want !== had) { pl.other = Math.max(0, (Number(pl.other) || 0) + (want - had)); pl.goods = want; }
  }
  /* v554 — ONE FUNCTION OWNS THE COST TOTAL. The rows the card prints are the rows this total is made of, so the
     number the player reads and the number the wallet moved cannot drift apart. */
  /* v696 - THE HANDS CAP COMES AFTER EVERY LIFT. Every lift the month carries - the manager's policy, the brand, the
     market swing, a decision's promise, the reinvestment boost - lands on the takings, and the cap the engine applied to
     the door never saw any of them. A licensed firm therefore billed more every month with the same payroll: a manager-run
     law firm opened at 42.0 per cent and finished the year at 59.8, 481,342 billed by the nine lawyers who billed 324,396
     in month one. The work a licensed team cannot serve is turned away here, on the settled takings, so the takings and the
     payroll that earns them move together; hiring is how the firm grows. Launch-gated, so no booked month moves. */
  if (!catalogueBiz && pl.revenue > 0) {
    const handsCap = licensedHandsCap(S, biz);
    if (handsCap !== null && handsCap < pl.revenue) {
      pl.handsTurnedAway = Math.round(pl.revenue - handsCap);
      pl.revenue = Math.max(0, Math.round(handsCap));
    }
  }
  /* v788 - THE FLOOR'S CAP IS THE LAST WORD ON A SHOP'S TAKINGS, at the same place v696 puts a licensed firm's hands cap and for
     the same reason: every lift the month carries - the manager's policy, the brand, the market swing, a decision's promise, the
     reinvestment boost - lands on the takings after the engine's door cap, and all of them are demand, not price. They bring
     people the crew has to serve, so they belong inside the cap and not on top of it. Measured on the Egypt 2026 Maadi retail
     shop (250 m2, full time, self-run): the door wanted 3,471,333, the floor and the crew could serve 660,000, and the month
     printed 759,000 - the cap plus the lifts. What the unit cannot serve is turned away here, on the settled takings, so the
     card prints one number and the capacity object agrees with it. Launch-gated on floorCapacityV687, so no booked month moves. */
  const doorRevenueBeforeFloorCap = Number(pl.revenue) || 0;
  if (!catalogueBiz && pl.floorCapacity !== null && Number.isFinite(Number(pl.floorCapacity)) && Number(pl.floorCapacity) > 0
      && Number(pl.floorCapacity) < Number(pl.revenue)) {
    /* v792 - THE THREE NUMBERS ADD UP. This recorded the larger of the door's turned-away and the floor's, so when the door had
       already turned away more than the floor does, the floor's share was silently dropped and the card's own arithmetic did not
       close: the door (served + turned away) came out smaller than the takings the month had before the cap. Measured USA 2026,
       retail shop, full time: 110,282 recorded where the door was 140,510 and the served 26,285, so 3,943 went missing; Egypt
       2026: 2,546,666 recorded where the door was 3,305,666 and the served 660,000, 99,000 missing. The door turned away one
       share at its own stage and the floor turns away another from the takings the lifts brought, so the two are added: served
       plus turned away is then exactly the takings the month held before this line. No net, no cost, no band moves. */
    pl.turnedAway = Math.round((Number(pl.turnedAway) || 0) + (Number(pl.revenue) - Number(pl.floorCapacity)));
    pl.revenue = Math.max(0, Math.round(Number(pl.floorCapacity)));
    /* v797 - WHAT THE FLOOR COULD NOT SERVE, THE SHOP DOES NOT BUY (v687's own rule, applied where the cap now lands). v687 put
       the goods and the takings-driven overheads on the served share; v788 then moved the cap to the END of the month, after
       those lines had already been priced on the door, so a shop that served a fifth of its door was still buying stock for the
       customers it turned away. Measured USA 2026, retail shop, full time, 250 m2: door 40,980, served 26,285, goods priced on
       the door at 19,686 against 17,118 for what was served - 2,568 of stock bought for nobody.
       The goods are priced again from the SERVED takings at the trade's own stock share, the trade cost follows the purchases it
       is a rate on, and the overhead lines are priced again on the served month by the same function that priced them on the
       door - the same call with the served takings, no factor and no estimate. other is rebuilt from those three parts so the
       cost rows still add to the month, and the named goods line is the same figure that sits inside it. */
    if (Number(pl.stockShare) > 0) {
      const servedShare = pl.revenue / Math.max(1, doorRevenueBeforeFloorCap);
      const goodsServed = Math.max(0, Math.round(pl.revenue * Number(pl.stockShare)));
      const tradeCostServed = Math.max(0, Math.round((Number(pl.tradeCost) || 0) * servedShare));
      let ohTotal = (Array.isArray(pl.overheads) ? pl.overheads : []).reduce((n, o) => n + (Number(o.amount) || 0), 0);
      try {
        const oh = businessOverheads(S, biz, { takings: pl.revenue, goods: goodsServed, spoilage: 0 });
        if (oh && Array.isArray(oh.lines)) { pl.overheads = oh.lines; ohTotal = Number(oh.total) || 0; }
      } catch (_) { /* the lines it already carried stay, and the total above is theirs */ }
      pl.goods = goodsServed;
      /* v876 - the trade cost is one of the lines the call above prices, on the served takings, so it is read back from the
         lines rather than scaled a second time here: adding it again charged the shop twice for one cost. */
      pl.tradeCost = (Array.isArray(pl.overheads) ? (pl.overheads.find(o => o.id === 'tradeCost') || {}).amount : 0) || tradeCostServed;
      /* Weak9-B: the rebuild keeps the month-effect costs already in
         other (a stock delivery, overtime, marketing goods) — they are
         real bills, not part of the goods the floor turned away. */
      pl.other = Math.max(0, Math.round(goodsServed + ohTotal + (Number(pl.monthEffectCostInOther) || 0)));
      pl.stockServedShare = Number(servedShare.toFixed(4));
    }
  }
  /* v771 - the row's recorded total, scaled to the takings the shop SETTLED at (every lift has landed by here, the staff's role add
     included, as ruled), less the payroll and rent named inside it. The overhead lines are inside the total, so the line carries
     the total less everything named. NO FLOOR: where the people and the rent exceed the row's figure the line goes negative and
     the shortfall is named on the month, not absorbed. The staff's own cost saving stays its own named line (staffSavings). */
  if (pl.recordedTotalWins === true && Number(pl.recordedCostRevenue) > 0) {
    const scaledTotal = Math.round(pl.recordedCostTotal * (Math.max(0, Number(pl.revenue) || 0) / pl.recordedCostRevenue));
    const ohTotal = (Array.isArray(pl.overheads) ? pl.overheads : []).reduce((n, o) => n + (Number(o.amount) || 0), 0);
    pl.recordedScaledTotal = scaledTotal;
    /* v813 - THE TOTAL IS A FLOOR, NOT A TARGET. Parent's ruling, 6 Dec 2026. The stored row is what this trade costs at this
       size, and it is the right figure until the player hires past it: rent, payroll and the manager's wage are money that
       actually leaves, and a month that books less than it pays is telling him a hire is free. So the effective total is the
       larger of the row's figure and the cost named inside it, and the residual line is set from that larger figure - which is
       what stops it going negative however many people he hires. The contradiction note stays, because it still names the gap
       between the row and the people it is being asked to carry. */
    const namedFloor = Math.round((Number(pl.rent) || 0) + (Number(pl.wages) || 0) + (Number(pl.manager) || 0) + (Number(pl.employerCosts) || 0));
    const effectiveTotal = Math.max(scaledTotal, namedFloor);
    pl.costFloorRaised = effectiveTotal > scaledTotal ? effectiveTotal - scaledTotal : 0;
    pl.other = effectiveTotal - pl.namedInsideCost + (Number(pl.decisionCost) || 0) + (Number(pl.safetyCost) || 0) + (Number(pl.monthEffectCostInOther) || 0); /* Weak9-B: month-effect bills sit on top of the row's total, as decision and safety costs already did */
    pl.costContradiction = pl.namedInsideCost + ohTotal > scaledTotal ? pl.namedInsideCost + ohTotal - scaledTotal : 0;
    pl.costContradictionNote = pl.costContradiction > 0
      ? 'The row records ' + scaledTotal + ' a month of total cost for a month this size, and the wages, rent and other costs it carries come to ' + (pl.namedInsideCost + ohTotal) + ': the row is too low for the people the trade takes, and the shortfall is ' + pl.costContradiction + '.'
      : null;
  }
  /* v772 - WHAT THE ROSTER IS WORTH, AS ONE NUMBER ON THE MONTH. Each person's own sentence stays; the sum of their extra sales
     over the month's settled takings, and of their cost saving over the month's costs, is stated once so a player can read what
     his people are worth instead of adding ten percentages that are each priced on a different base. */
  const _staffAdd = Number(pl.staffRevenueAdd) || 0, _staffCost = Number(pl.staffCostAdd) || 0;
  if (_staffAdd > 0 && pl.revenue > 0) pl.staffRevenueShare = _staffAdd / pl.revenue;
  /* Weak19-A: the standing running-cost share (sell-more and product
     lines cost more to run, upgraded equipment costs less) on the
     month's other costs, once, named. A recorded-total month already
     carries the monthlyCost write inside its total, so it is skipped
     there rather than charged twice. */
  pl.standingCostDelta = 0;
  if (standingLevers.costShare && pl.recordedTotalWins !== true) {
    const base = Math.max(0, (Number(pl.other) || 0) - (Number(pl.decisionCost) || 0) - (Number(pl.safetyCost) || 0) - (Number(pl.monthEffectCostInOther) || 0));
    pl.standingCostDelta = Math.round(base * standingLevers.costShare);
  } else if (standingLevers.costShare && Number(pl.costFloorRaised) > 0) {
    /* Weak24-B: a recorded-total month whose named floor binds absorbs
       the monthlyCost write whole: a car wash paid 35,000 for equipment,
       its recorded total fell 22,500 to 21,825, and the wage floor
       swallowed every pound, settling exactly 0 for three months
       (other costs read 0). Where the floor binds, the share lands on
       the month's named running costs (the overhead lines) instead,
       modelled; where the recorded total itself binds, the write
       already settles inside it and this would charge it twice. */
    const base = (Array.isArray(pl.overheads) ? pl.overheads : []).reduce((n, o) => n + Math.max(0, Number(o.amount) || 0), 0);
    pl.standingCostDelta = Math.round(base * standingLevers.costShare);
  }
  /* Weak29-A, corrected: VAT/GST/sales-tax registration. Over the
     modelled yearly threshold the business pays over the tax it
     collects from customers on top of its prices, less the tax on
     what it buys (taxDepth owns the table). The month's takings and
     costs are net-of-VAT trading figures, so the remittance is money
     held for the tax office, not a cost of the trade: it stays off
     costs, profit, profit tax and net, and is carried on the month
     (pl.vat) and the Tax panel instead. Adding it to costs counted
     the tax twice - the catalogue prices, recorded row totals and
     sourced margins already sit on the net basis - and broke the
     margin bands, the recorded totals and the delivery charge. */
  {
    const vq = vatQuote(S, biz, pl);
    pl.vat = vq.vatLocal; pl.vatName = vq.name; pl.vatLabel = vq.label;
    pl.vatRegistered = vq.registered;
    if (vq.registered && !biz.vatRegistered && !alreadyFoldedThisMonth) {
      biz.vatRegistered = { year: S.year, month: S.month, country: vq.country };
      recordJournal(S, `${biz.name} is now registered for ${vq.name}: its takings are over the modelled ${formatMoney(vq.thresholdNative, vq.country)} a year threshold, so the ${vq.name} it collects from customers on top of its prices is paid over each month, less the tax on what it buys, and does not come out of its profit.`, 'money');
    }
  }
  pl.costs = Math.max(0, Math.round(businessCostTotal(pl)));
  /* v813 - AND THE SAME FLOOR ON THE TOTAL THE MONTH BOOKS, so no assembly of lines can put the month below the money it pays. */
  if (pl.recordedTotalWins === true) {
    const namedFloor2 = Math.round((Number(pl.rent) || 0) + (Number(pl.wages) || 0) + (Number(pl.manager) || 0) + (Number(pl.employerCosts) || 0));
    if (namedFloor2 > pl.costs) { pl.costFloorRaised = (Number(pl.costFloorRaised) || 0) + (namedFloor2 - pl.costs); pl.costs = namedFloor2; }
  }
  if (_staffCost < 0 && pl.costs + -_staffCost > 0) pl.staffCostShare = -_staffCost / (pl.costs - _staffCost);
  if (pl.staffRevenueShare || pl.staffCostShare) pl.staffLiftNote = 'Staff: ' + (pl.staffRevenueShare ? '+' + (100 * pl.staffRevenueShare).toFixed(1) + ' per cent of takings' : '') + (pl.staffRevenueShare && pl.staffCostShare ? ', ' : '') + (pl.staffCostShare ? '-' + (100 * pl.staffCostShare).toFixed(1) + ' per cent of costs' : '') + ' from the roster.';
  pl.profit = pl.revenue - pl.costs;
  /* v577 - TAX FOLLOWS THE COUNTRY THE SHOP TRADES IN, not the player's. This call site passed neither the country nor the
     book, so a Manchester shop paid Egypt's brackets and its own month said so on the card. */
  const ti = computeBusinessTax(S, pl.profit, biz.country || S.country, biz.figuresCurrency || biz.country || S.country);
  pl.tax = ti.tax;
  pl.taxLabel = ti.label;
  pl.net = pl.profit - pl.tax;
  /* v578 - WHAT THE SHOP KEPT FOR STOCK IS NOT HIS TO SPEND. The engine bought the shelf it needed out of the month's kept
     when the shop's own money could not cover it. This is the one place that figure is read and clamped to the month that
     actually settled (the tax line above is the country's, and the engine's own tax call can differ by a bracket), and both
     figures the screen and the settlement use are written here, so no site recomputes them. */
  pl.shelfPaidFromMonth = 0;
  /* v889 - THE FIELD READS THE WAY THE MONEY WENT: what the household PUT IN, positive when he pays and zero when he does not.
     It printed the month's net, so a shop losing 156,211 reported the household as paid -156,211 - the loss with the opposite
     sign from the direction the money moved. The month's own net is already on the month. */
  pl.householdPaid = Math.max(0, Math.round(-(Number(pl.net) || 0)));
  /* v2.17 — THE one place biz.repeatRate moves (0..1, 0.5 neutral):
     the share of customers who come back. Good staff pull it up and
     bad staff pull it down ((avgSkill/100 − 0.5) × 0.04); premium
     prices push some customers away (−0.02) and value prices bring
     some back (+0.01); a profitable month brings people back (+0.01)
     and a losing month loses some (−0.02); a decision that landed
     this month moves it by its own repeatRateDelta (critic, competition,
     supplier, contract, co-founder, slices — decided in
     businessDecisions.js, applied here and nowhere else). Guarded by
     the same monthly flag as the other state-changing bits, so a
     second call in the same month never moves it twice. */
  if (!alreadyFoldedThisMonth) {
    const staff = biz.staff || [];
    const avgSkill = staff.length
      ? staff.reduce((s, st) => s + (Number(st.skill) || 0), 0) / staff.length
      : 50;
    let repeatDelta = ((avgSkill / 100) - 0.5) * 0.04;
    const pricingDir = Number(biz.buffs?.pricingDir || 0);
    if (pricingDir === 1) repeatDelta -= 0.02;
    else if (pricingDir === -1) repeatDelta += 0.01;
    /* v2.21 GAME DESIGN (mine, unsourced): in new lives a profitable month stops adding repeat customers once the rate is 0.8, so profit and a manager's monthly pull alone cannot ratchet revenue up to the +20% the rate allows; skill and decisions still move it, and a losing month still lowers it. */
    if (pl.net > 0) { if (!(S.rules?.repeatCap && Number(biz.repeatRate ?? 0.5) >= 0.8)) repeatDelta += 0.01; }
    else if (pl.net < 0) {
      /* v2.22 GAME DESIGN (mine, unsourced; NEW LIVES ONLY, same
         repeatCap guard as the profit side above so old saves keep
         the flat -0.02): a losing month costs repeat customers in
         proportion to how deep the loss is — a near-break-even month
         costs a token 0.002, a month that loses a fifth or more of
         its revenue costs the old full 0.02. The flat penalty made
         every loss equally fatal, so a firm in a shallow early dip
         bled regulars as fast as one collapsing, and two bad months
         started a spiral that profit alone could not stop (probe at
         b28b820: accounting_firm seed 23, 48% -> 12% repeat, dead at
         month 20). A deep loss still bleeds at the old full rate, so
         a failing firm still fails. */
      if (S.rules?.repeatCap) {
        const depth = Number(pl.revenue) > 0 ? (-pl.net / pl.revenue) : 1;
        repeatDelta -= clamp(depth * 0.1, 0.002, 0.02);
      } else repeatDelta -= 0.02;
    }
    repeatDelta += Number(eff.repeatRateDelta) || 0;
    /* v2.17 W2 — monthEffects (W3/W4 contract): their repeat-rate
       delta lands here, in this one place, with everything else. */
    { const mgr = Number(me.repeatRateDelta) || 0; if (!(mgr > 0 && S.rules?.repeatCap && Number(biz.repeatRate ?? 0.5) >= 0.8)) repeatDelta += mgr; } /* v2.21: the manager's monthly pull on repeat customers (+0.022 a month) stops at 0.8 in new lives, the same cap as profit (GAME DESIGN, mine, unsourced) */
    /* Weak-area slice A (cafe balance): REPEAT CUSTOMERS CHURN, SO THE RATE SETTLES INSTEAD OF RATCHETING.
       Skill, profit and the manager's pull each added their flat delta every month with no offset - the
       skill term was not even under the 0.8 cap - so a profitable shop walked to 0.92-1.00 repeat over
       two to three years and the rival's contested share (1 minus repeat) shrank to nothing: loyalty
       with no churn is a printer with a longer fuse. The settled figure the forecast already quotes is
       0.83 (the academic series in forecastSteadyMonth above), so growth now diminishes as the rate
       approaches a 0.90 ceiling: the whole positive delta is scaled by the headroom left, full at the
       0.5 a shop opens with, a fifth at 0.82, nothing at 0.90. Losing months and bad decisions still
       cost the full delta. Set at launch (repeatChurnV1); a shop already trading keeps its ratchet. */
    if (biz.repeatChurnV1 === true && S.rules?.repeatCap && repeatDelta > 0) { /* weak2 triage: old lives (repeatCap off) keep the ratchet they were promised, like every other repeat term above */
      const rate = Number(biz.repeatRate ?? 0.5);
      repeatDelta *= Math.max(0, Math.min(1, (0.90 - rate) / 0.40));
    }
    biz.repeatRate = clamp((Number(biz.repeatRate ?? 0.5)) + repeatDelta, 0, 1);
  }
  pl.repeatRate = Number((Number(biz.repeatRate ?? 0.5)).toFixed(3));
  biz._monthlyFoldMonth = monthIdx;
  biz.lastPL = pl;
  /* 11. v2.17 W2 — the outcome, once a month (guarded). A losing
     month wears the team down (morale −3 each) — that is the cascade:
     losses -> morale falls -> revenue falls -> more losses. Retained
     earnings move with the net, the brand moves with the month, the
     monthEffects are cleared so they never land twice, a business
     meeting all five breakout conditions becomes a group, and the
     distress check warns twice before it kills. */
  if (!alreadyFoldedThisMonth) {
    /* v575 - THE MONEY THE MONTH MOVED, NOT THE PROFIT IT BOOKED. Goods and spoilage are stock leaving the shelf, not cash
       leaving the shop: the shop already paid for that stock when it bought it, and the shelf carries it at cost. Adding
       those two back makes retainedEarnings the shop's cash, so cash plus the shelf changes by exactly what the month kept.
       Without this the shop paid for the same beans twice and every shop with stock in it bled for owning it. */
    const drawn = pl.shelfDraw ? (Number(pl.shelfDraw.goods) || 0) + (Number(pl.shelfDraw.spoilage) || 0)
      : (Number(pl.goods) || 0) + (Number(pl.spoilage) || 0);
    /* v578 - A SHOP'S CASH IS ITS STOCK FLOAT, NOT A SECOND COPY OF THE HOUSEHOLD'S MONEY. This line credited the month's
       kept to the shop's own account as well as paying it to the household, so the same profit sat in two pockets and the
       shop's money grew while it traded and never came back out of it. A shop that settles from a catalogue now takes the
       stock that left its shelf (which is what it re-buys with) and the month's kept goes to the household, less whatever the
       shop had to keep to fill the shelf. Every other kind of business keeps the line it had. */
    biz.retainedEarnings = Math.round((Number(biz.retainedEarnings) || 0) + (settlesFromCatalog(biz.typeId) ? drawn : pl.net + drawn));
    const brandDelta = applyBrandMonth(S, biz, pl);
    pl.brandDelta = brandDelta;
    pl.brandValue = Number(biz.brandValue ?? 1000);
    if (me.moraleDelta !== 0) {
      for (const e of (biz.staff || [])) {
        e.morale = clamp(Math.round(Number(e.morale) || 0) + me.moraleDelta, 5, 100);
      }
    }
    if (pl.net < 0 && businessIsManaged(S, biz)) {
      /* A losing month wears the team down — but only for a business
         that is actually being run. An unmanaged business already
         loses 6 morale a month to the unmanaged decay
         (businessCapacity.js owns that number); charging it another
         3 here would double-count the same neglect, and the v214-w1
         check measures the unmanaged −6 exactly. */
      for (const e of (biz.staff || [])) {
        e.morale = clamp(Math.round(Number(e.morale) || 0) - LOSING_MONTH_MORALE_DROP, 5, 100);
      }
    }
    /* v2.17 merge — the staff who work here move the numbers EVERY
       month, not only in the month they were hired. The role
       contribution (what the current staff do for the business) is
       stamped on hire/fire/train/promote and lives in
       biz._lastRoleEffects; it carries over into next month's
       monthEffects, so a chef hired in January still matters in
       February. Without this, monthEffects were cleared here and
       nothing re-stamped them — the role effect lasted exactly one
       month, and the 12-month skill gap W3 measured never showed up
       in the real settlement (v217-verify 5c). Only the role part
       carries over: the operations effects (marketing, overtime,
       stock, prices) are one-month actions and are gone. The morale
       lift does NOT carry over — it lands once, when the staff
       changes (W3's design; their 12-month harness never re-applies
       it) — so _lastRoleEffects.moraleDelta is zeroed here too, or
       the next stamp would subtract a lift that already landed.
       A business that was never stamped (a hand-built record) carries
       nothing, so the W2 (g) exactness test still measures exactly
       what it sets. */
    const roleCarry = biz._lastRoleEffects;
    if (roleCarry && typeof roleCarry === 'object') {
      biz.monthEffects = {
        revenueMult: Number(roleCarry.revenueMult) || 1,
        revenueAdd: Number(roleCarry.revenueAdd) || 0,
        costAdd: Number(roleCarry.costAdd) || 0,
        /* v891 - the carried role effect keeps the base it was priced on, or the fold below cannot re-price it (see businessRoles.js) */
        _roleBase: Number(roleCarry._roleBase) || 0,
        _roleRevAdd: Number(roleCarry._roleRevAdd) || 0,
        _roleCostAdd: Number(roleCarry._roleCostAdd) || 0,
        repeatRateDelta: Number(roleCarry.repeatRateDelta) || 0,
        moraleDelta: 0,
        notes: [...(roleCarry.notes || [])]
      };
      biz._lastRoleEffects = { ...roleCarry, moraleDelta: 0 };
    } else {
      biz.monthEffects = null; /* cleared — an effect lands once, in its month */
      biz._lastRoleEffects = null;
    }
    if (!biz.group && !biz.isBranch) {
      const bc = breakoutCheck(S, biz);
      if (bc.ok) formGroup(S, biz);
    }
    checkDistressAndDeath(S, biz, pl);
    /* v561 - A REFUSED MONTH STAYS REFUSED. The block in computeBusinessMonth zeroes the takings, and then three things
       downstream can put money back on the line: a month effect's additive revenue, a reinvest boost and a district
       ceiling that overwrites the total with the street's pool. A clinic with no doctor was taking 17,050 that way. A
       refusal is a refusal, so the takings are zeroed once more after every one of them, and the cost rows stay: the rent
       and the payroll are still owed whether or not the trade may open. */
    if (pl.blockedRole) {
      pl.revenue = 0;
      if (Array.isArray(pl.items)) for (const it of pl.items) { it.units = 0; it.revenue = 0; it.cogs = 0; }
      pl.refusedRevenue = true;
    }
  }
  return pl;
}

/* v614 - ONE CAUSE, ONE NUMBER, MEASURED. A month's season and its weather are each priced by replaying the same month on a
   copy of the business, from the same draw position, with that one cause switched off, and taking the difference in takings.
   The draw position is rewound and put back, so the replay sees the same swing the month saw and the cause is the only thing
   that differs. The month's own caches are cleared on the copy, or the replay would hand back the month it already has.
   If a replay fails, no line is printed: a number nobody measured is worse than a blank. */
function priceVarianceLines(S, bizBefore, pl, rngAtEntry, opts) {
  const lines = [];
  const causes = (pl && pl.variance && pl.variance.causes) || [];
  if (!causes.length || !S || !bizBefore) return lines;
  /* PRICED ONE AFTER THE OTHER, NOT SIDE BY SIDE. Two causes can take the same units twice: in a month the door decides,
     switching the season off and switching the weather off each give back the same trade, and the two lines would add to
     more than the month lost. Each cause is therefore priced with the ones before it already removed, so the lines add up
     to the whole difference to the pound and no cause is paid for twice. */
  let runT = Math.round(Number(pl.revenue) || 0), runS = Math.round(Number(pl.spoilage) || 0);
  const offIds = [];
  for (const c of causes) {
    offIds.push(c.id);
    const measure = c.measure === 'spoilage' ? 'spoilage' : 'takings';
    let off = null;
    /* v796 - A MEASUREMENT THAT WRITES IS NOT A MEASUREMENT. The replay runs on a copy of the whole life, not on the life's
       own records: its journal lines, its sequence, its scenes and anything else the month engine touches land on the copy and
       are thrown away with it. The old code replayed on the real state and put the journal and the sequence back afterwards,
       which is a restore that had to remember every field the replay writes, and every field it forgot was a leak into the
       diary. Nothing is restored now, because nothing is written. */
    let sandbox = null;
    try {
      let copy = null;
      try { copy = structuredClone(bizBefore); } catch (e) { try { copy = JSON.parse(JSON.stringify(bizBefore)); } catch (e2) { copy = null; } }
      if (!copy) break;
      copy.lastPL = null; copy.lastMonth = null; copy._monthlyFoldMonth = null; copy._chainLevers = null;
      if (copy.receivables) copy.receivables = { ...copy.receivables, lastMonth: null };
      try { sandbox = structuredClone(S); } catch (e) { try { sandbox = JSON.parse(JSON.stringify(S)); } catch (e2) { sandbox = null; } }
      if (!sandbox) break;
      if (typeof rngAtEntry === 'number') sandbox.rngState = rngAtEntry;
      const p2 = computeBusinessMonthFull(sandbox, copy, { ...opts, varianceOff: [...offIds] });
      off = p2 ? { takings: Math.round(Number(p2.revenue) || 0), spoilage: Math.round(Number(p2.spoilage) || 0) } : null;
    } catch (e) { off = null; }
    if (!off) continue;
    /* a bad batch is not measured in takings: it is measured on the row it lands on, the spoilage write-off */
    const amount = (measure === 'spoilage' ? runS - off.spoilage : runT - off.takings);
    runT = off.takings; runS = off.spoilage;
    /* a number too small to read is noise on a screen, so it is marked rather than printed as if it mattered: half a per
       cent of the month's takings is the line between a cause the player can see and rounding */
    const material = Math.abs(amount) >= Math.max(1, Math.round((Number(pl.revenue) || 0) * 0.005));
    /* v616 - AN EVENT THAT HAPPENED PRINTS EVEN WHEN IT COST NOTHING. A person off sick on a month the door limited, a bad
       batch on a month with nothing left on the shelf: the sentence says what happened, the amount is zero and it is not
       material, and the screen prints the sentence with no figure. Hiding it because it was free would be the world speaking
       only when it costs money. The sky is not in this: a season always happens, so it prints only when it prices. */
    if (amount || c.always) lines.push({ id: c.id, label: c.label, amountLocal: amount, measure, material: amount ? material : false });
  }
  return lines;
}

/* v9xx - THE RULESET A MONTH WAS SETTLED UNDER, STAMPED ON THE MONTH ITSELF. A saved month is evidence of what the rules said
   when it settled, and a month settled under rules that no longer exist cannot be compared with one settled today: his save's
   booked months predate the demand anchor, the band, the shelf put-back and the ledger's spoilage rule. The stamp is a date and
   a counter, moved whenever a rule that moves a settled number changes, so a probe can tell "this differs, look at it" from
   "this was settled by different rules". */
export const RULESET_VERSION = '2026-12-10.1';
/* Weak8-C: opts.skipVarianceLines is for probe settles that read only
   the month's units (a serve probe sizing a shelf): priceVarianceLines
   replays the settled month once per variance cause on sandbox clones
   purely to annotate out.varianceLines, after the settle, writing
   nothing back to S or biz - so a probe that discards the annotation
   can skip the replays and the bizBefore clone they need, and every
   figure it reads is the same. A month anyone prints never sets it. */
export function computeBusinessMonthFull(S,biz,opts={}){const rngAtEntry=S&&typeof S.rngState==='number'?S.rngState:null;
  /* v614 - THE COPY THE CAUSES ARE PRICED ON HAS TO BE THE SHOP AS IT STOOD BEFORE THE MONTH RAN. Taken after the settle
     it would be a shop whose shelf the month has already sold, so the replay would be stock-bound and the cause would be
     charged for the whole month's trade. Taken here, before anything moves, the replay differs from the month by the
     cause and by nothing else. */
  /* v615 - WHAT GOES WRONG INSIDE THE SHOP, decided once per month from its own hash: a person off sick, a bad batch. Their
     inputs ride into the settle with the month's levers, and their lines are priced the same way the weather's are. */
  try{opts={...opts,mishaps:mishapsFor(S,biz,opts.varianceOff,shelfValueLocal(S,biz),counterRolesFor(biz))};}catch(_e3){opts={...opts,mishaps:{causes:[],staffOut:{},batchPoints:0,mishapError:String((_e3&&_e3.message)||_e3)}};}
  let bizBefore=null;try{const anyCause=(varianceFor(S,biz,opts.varianceOff).causes||[]).length+((opts.mishaps&&opts.mishaps.causes)||[]).length;if(!opts.varianceOff&&!opts.skipVarianceLines&&anyCause>0){try{bizBefore=structuredClone(biz);}catch(_e){bizBefore=JSON.parse(JSON.stringify(biz));}}}catch(_e2){bizBefore=null;}const capitalRestated=keepCapitalCurrent(S,biz);if(biz?.receivables?.lastMonth===S.year*12+S.month&&biz.lastPL?.receivables)return biz.lastPL;const pl=computeBusinessMonthOperating(S,biz,opts);if(!pl)return pl;settleCompetitionMonth(S,biz,pl);settleCompliance(S,biz,pl);{const claim=settleBusinessInsuranceClaim(S,biz,pl);if(claim){const ti=computeBusinessTax(S,pl.profit,biz.country||S.country,biz.figuresCurrency||biz.country||S.country);pl.tax=ti.tax;pl.taxLabel=ti.label;pl.net=pl.profit-pl.tax;}}settleCustomers(S,biz,pl);const out=applyReceivables(S,biz,pl,(Sx,profit)=>computeBusinessTax(Sx,profit,biz.country||S.country,biz.figuresCurrency||biz.country||S.country));
  /* v613 - the year's capital restatement rides on the month it happened in, and on no other: the money block prints it,
     the statement does not, because it is not a profit and loss item. */
  if(out&&capitalRestated)out.capitalRestated=capitalRestated;
  /* v578 - THE SHELF IS PAID FOR OUT OF THE MONTH THAT HAS FINALLY SETTLED, which is this point and no earlier: the fold does
     not know the month effects, the growth reinvestment, the country's tax or the receivables, and stock bought with any of
     those still wrong leaves the shop holding units the month never paid for. */
  if(out&&settlesFromCatalog(biz.typeId)){try{const got=buyShelfFromMonth(S,biz,out.net)||{spent:0,units:0};const cap=Math.min(Math.max(0,Math.round(Number(got.spent)||0)),Math.max(0,Math.round(Number(out.net)||0)));out.shelfPaidFromMonth=cap;out.householdPaid=Math.max(0,Math.round(-((Number(out.net)||0)-cap)));if(got.units>0){out.stockOrder=out.stockOrder?{...out.stockOrder,units:Number(out.stockOrder.units||0)+got.units,cost:Math.round(Number(out.stockOrder.cost)||0)+Math.round(Number(got.spent)||0),paidFromMonth:cap}:{units:got.units,cost:Math.round(Number(got.spent)||0),paidFromMonth:cap,partial:true};}}catch(_){out.shelfPaidFromMonth=0;out.householdPaid=Math.round(Number(out.net)||0);}}
  /* v614 - THE SEASON AND THE WEATHER GET A NUMBER ONLY WHERE ONE CAN BE MEASURED, here, after the month has settled. */
  if(out&&out.variance&&out.variance.causes&&out.variance.causes.length&&!opts.varianceOff&&!opts.skipVarianceLines)out.varianceLines=priceVarianceLines(S,bizBefore,out,rngAtEntry,opts);
  /* v784 - the shelf's month as facts (businessEngine shelfMonthFactsV784); read off the settled month, moves no money */
  if(out&&settlesFromCatalog(biz.typeId)){try{out.shelfMonth=shelfMonthFactsV784(S,biz,out);}catch(_e4){out.shelfMonth=null;}}
  if(out)out.rulesetV=RULESET_VERSION;
  return out;}


/* v554 — THE LAUNCH CARD QUOTES THE MONTH IT WOULD SETTLE, not a multiplier of the venture's stored baseline. It builds the
   business on a copy of the state and runs the same settlement the game runs, so the figure on the card and the first real
   month come from one function. Nothing is written to the real state. */
/* One copy for every preview: the world copy that drops scene callbacks, with a JSON fallback that drops any other
   function rather than throwing. Returns null only when neither can copy the state at all. v594 - exported, because the
   launch card's own projection in the screens file was still calling structuredClone and giving up the moment a decision
   was open, so every card on the Start screen read "no month priced" while he had a decision waiting. */
export function cloneForPreview(S) {
  try { return cloneWorld(S); }
  catch (e) {
    try { return JSON.parse(JSON.stringify(S)); }
    catch (e2) { return null; }
  }
}

const _launchMonthPreviewCache = new Map();
export function launchMonthPreview(S, bp, opts = {}) {
  /* evaluateBusinessLaunch asks this twice with identical options for a manager-run shop (the card's
     manager month and the press month the warning reads), and asks it again for every mode the same
     venture is evaluated in. One question, one answer, keyed on the whole state (see memoisedPricing). */
  return memoisedPricing(_launchMonthPreviewCache, [S, bp, opts], () => launchMonthPreviewUncached(S, bp, opts));
}
function launchMonthPreviewUncached(S, bp, opts = {}) {
  if (!S || !bp) return null;
  if (launchPreviewState.depth > 0) return null;
  /* v555 — A PREVIEW MUST NOT CRASH ON AN OPEN DECISION. structuredClone throws "could not be cloned" the moment the
     state holds a callback, and an open decision holds one, which is exactly when a player is choosing what to start.
     cloneWorld strips the scene fields that carry functions; if anything else ever carries one, the JSON fallback drops
     it instead of throwing, because a quote is worth more than a crash and neither path writes to the real state. */
  const temp = cloneForPreview(S);
  if (!temp) return null;
  /* The card carries two numbers on two builds by ruling: the first month is measured with the real shelf, the steady month leaves the shelf out and stays on the press build so it remains the forecast v668 pins. Build it here, on a copy taken
     before the quote's measured shelf and cloned shortlist, exactly as the press builds it. The first-month
     quote below carries the measured shelf; the steady forecast does not move. */
  let steadyPress = null;
  launchPreviewState.depth++;
  if (FOOTFALL_TRADES.has(String(bp.id))) {
    try {
      const pressState = cloneForPreview(S);
      if (pressState) {
        let pressMgr = opts.manager || null;
        if (opts.runBy === 'manager' && !pressMgr) {
          const ev0 = evaluateBusinessLaunchLight(pressState, bp);
          pressMgr = managerShortlist(pressState, { country: pressState.country, monthlyRev: ev0.revLocal, capitalInvested: ev0.capitalLocal, staff: [], mode: 'part_time', manager: null, typeId: bp.id })[0] || null;
        }
        if (opts.cashAside === true) { pressState.money = pressState.money || {}; pressState.money.cash = Math.max(Number(pressState.money.cash) || 0, 1e12); }
        const made = createBusiness(pressState, bp.id, 'Preview', {
          runBy: opts.runBy === 'manager' ? 'manager' : 'self',
          manager: pressMgr,
          mode: opts.mode === 'full_time' ? 'full_time' : 'part_time',
          preview: opts.pressBuild === true ? false : !FOOTFALL_TRADES.has(String(bp.id))
        });
        const pressBiz = made && made.ok !== false ? (pressState.career.businesses || []).slice(-1)[0] : null;
        if (pressBiz) steadyPress = forecastSteadyMonth(pressState, pressBiz);
      }
    } catch (_) { steadyPress = null; }
  }
  try {
    let mgr = opts.manager || null;
    if (opts.runBy === 'manager' && !mgr) {
      /* THE SHORTLIST IS DRAWN ON A COPY, NOT ON THE SHOP'S OWN DICE. managerShortlist takes rng draws from the
         state it is handed; drawing them from temp shifted every hire the quote then made, so the quoted roster
         (bakery skills 80/41, staff savings 560) was not the roster the press hires (73/64, savings 695) and the
         quote landed on no settled month. The card's own shortlist is already drawn on a clone for this reason
         (businessScreens openingProjection); the quote does the same. */
      const shortlistState = cloneForPreview(temp) || temp;
      const ev = evaluateBusinessLaunchLight(shortlistState, bp);
      mgr = managerShortlist(shortlistState, { country: shortlistState.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staff: [], mode: 'part_time', manager: null, typeId: bp.id })[0] || null;
      if (!mgr) return null;
    }
    /* A QUOTE IS A PRICE, NOT A WALLET TEST. A trade locked only by its startup capital (logistics, the roastery and the
       retail shop at 500,000 of cash) could not be built by the press at all, because the press refuses a launch the player cannot
       afford, so its quote came back empty and the card fell back to a stored-baseline estimate that is not a month. The caller
       that wants the month such a shop would settle asks for cashAside: this copy is given exactly the capital the trade needs and
       not a pound more, so the month is the shop's own month and the lock stays the card's business, printed beside the figure. A
       refusal money cannot fix (a degree, the age, the residency) is untouched here and still stops the build, which is what makes
       "no month" an honest answer for those trades. */
    if (opts.cashAside === true) {
      try {
        /* THE SAME RULE THE CARD'S OWN DRY RUN APPLIES (businessScreens.launchDryRun): a quote is a price, not a wallet test, so the
           copy is given cash it could never run out of and the lock stays the card's business. Giving it exactly the capital was not
           enough - the launch also pays its first month's rent and its onboarding out of that cash, so the press refused a trade the
           player could afford by the capital rule alone (logistics: 993,000 of capital, a refusal at exactly 993,000 of cash). */
        temp.money = temp.money || {};
        temp.money.cash = Math.max(Number(temp.money.cash) || 0, 1e12);
      } catch (_) { /* a copy that cannot be priced is refused by the press below, which is the same answer as before */ }
    }
    /* THE QUOTE OPENS WITH THE SHELF THE BUTTON BUYS. The press carries stockMonthUnits measured by the card's
       dry run (the month the shop can serve with the shelf taken out of the question, businessScreens
       launchDryRun) and the button passes it on; this quote passed nothing, so createBusiness sized the shelf
       from its anchored-door fallback and a manager-run cafe opened stock-bound: quoted takings 47,681 against
       a settled 63,162, goods riding on the short door. Measure the same serve month here, on a copy, and hand
       the final build the same figure the button carries. */
    const previewBuild = opts.pressBuild === true ? false : !FOOTFALL_TRADES.has(String(bp.id));
    let stockMonthUnits = Number(opts.stockMonthUnits) > 0 ? Math.round(Number(opts.stockMonthUnits)) : 0;
    if (!previewBuild && !(stockMonthUnits > 0)) {
      try {
        const probeState = cloneForPreview(temp);
        if (probeState) {
          probeState.career = probeState.career || {};
          probeState.career.businesses = [];
          probeState.career.business = null;
          probeState.career.employed = false;
          probeState.career.job = null;
          probeState.money = probeState.money || {};
          probeState.money.cash = 1e12;
          probeState.quoteMode = true;
          const made = createBusiness(probeState, bp.id, 'Preview', {
            runBy: opts.runBy === 'manager' ? 'manager' : 'self',
            manager: mgr,
            mode: opts.mode === 'full_time' ? 'full_time' : 'part_time',
            ...(opts.district ? { district: opts.district } : {}),
            ...(opts.unitId ? { unitId: opts.unitId } : {}),
            preview: false
          });
          const pb = made && made.ok !== false ? (probeState.career.businesses || []).slice(-1)[0] : null;
          if (pb) {
            pb.rngLock = 1;
            const probe = JSON.parse(JSON.stringify(pb));
            probe.shelf = {}; for (const id of Object.keys(pb.shelf || {})) probe.shelf[id] = 1000000;
            probe.shelfSeeded = true; probe.rngLock = 1;
            const sampleState = JSON.parse(JSON.stringify(probeState));
            sampleState.career.businesses = [pb];
            if (sampleState.month === 12) { sampleState.month = 1; sampleState.year = (sampleState.year || 2000) + 1; } else sampleState.month = (sampleState.month || 1) + 1;
            const open = computeBusinessMonthFull(sampleState, probe, { skipVarianceLines: true });
            stockMonthUnits = (open && Array.isArray(open.items) ? open.items : []).reduce((a, x) => a + (Number(x.units) || 0), 0);
          }
        }
      } catch (_) { stockMonthUnits = 0; /* no measured shelf: the build sizes its own, as before */ }
    }
    const res = createBusiness(temp, bp.id, 'Preview', {
      runBy: opts.runBy === 'manager' ? 'manager' : 'self',
      manager: mgr,
      mode: opts.mode === 'full_time' ? 'full_time' : 'part_time',
      ...(opts.district ? { district: opts.district } : {}),
      ...(opts.unitId ? { unitId: opts.unitId } : {}),
      ...(stockMonthUnits > 0 ? { stockMonthUnits } : {}),
      /* v668 - A FOOTFALL SHOP'S CARD IS PRICED ON THE SHOP THE PRESS BUILDS, ON ITS STEADY MONTH. A preview launch hired no rota,
         so the card's wages (egy 10,939, usa 4,915 for a manager-run cafe) were not what the five heads cost and the card showed
         no loss for a shop that settles near -46,000 a month in Egypt. Footfall trades are built the way the press builds them
         (launchOpeningRoster is the one owner of the heads, hired inside createBusiness) on this throwaway copy of the state,
         and settle the steady month (repeat rate 0.83, the same figure forecastSteadyMonth quotes) with no weather draw. */
      /* v790 - a caller may ask for the month the press builds (pressBuild), which is what the loss-risk warning needs; the
         card's estimate keeps the preview build it has always used. */
      preview: previewBuild
    });
    if (!res || !res.ok) return null;
    const biz = temp.career.businesses[temp.career.businesses.length - 1];
    /* v766 - A PREVIEW MIGRATES THE SHADOW IT BUILT, ONCE, AND WRITES NOTHING ELSE. This clone is a load of the save for this
       quote, and the month it settles reads premises, staff wages and books that the load path is what puts right; the record
       the press would create takes that same path here, in the shadow, where it is built. The real state is untouched. */
    temp.quoteMode = true;
    try { migrateBusinesses(temp); } catch (_) { /* a quote is worth more than a crash; the figures fall back to the stored ones */ }
    /* THE QUOTE IS THE FIRST MONTH, IN BOTH KINDS OF TRADE, AND THE STEADY MONTH IS A PROJECTION BESIDE IT. v668 returned
       forecastSteadyMonth here for a footfall shop and the first month for every other trade, so the card and the tables described
       two different months of the same shop: measured USA 2025 part-time self-run, the cafe was quoted 70,518 of takings against a
       card that printed its first month of 60,554, and the roastery 70,518 against 60,554. The steady figure is still worth having
       and is returned as `steady`, labelled as the projection it is, but the month the quote IS is the month the press settles first,
       which is the month the launch button charges. The repeat rate 0.83 that forecastSteadyMonth needs is set inside that forecast on
       its own copy; the first month runs on the shop's own repeat rate, which is what a shop opening today has. */
    let steady = null;
    if (FOOTFALL_TRADES.has(String(bp.id))) {
      const f = steadyPress || forecastSteadyMonth(temp, biz);
      if (f) steady = { revenue: f.revenue, costs: f.costs, net: f.net, wages: f.wages, rent: f.rent, manager: f.manager };
    }
    let pl = null;
    /* v9xx - THE QUOTE CARRIES THE WORLD'S OWN MULTIPLIER, because the month it is quoting carries it. The settle reads the
       world event's business revenue factor (economyEngine passes worldEventEffects(S, S.country).businessRevenue as
       opts.worldRevenueMult on every real month), and this quote passed nothing, so a quote priced during an active event
       quoted takings the month could never pay: measured Cairo bookshop 2025 on the launch card, the district quote read
       takings 208,243, goods 143,688, payroll 21,424 and net +19,148 where the press settled 187,269 / 129,215 / 21,424 and
       -8,078 - 187,269 / 208,243 is 0.8993, the 0.9 an active event put on that country's business revenue. The gap was one
       input, not arithmetic, so the quote asks the same function the month asks. */
    let worldRevenueMult = 1;
    try { worldRevenueMult = Number(worldEventEffects(temp, temp.country).businessRevenue) || 1; } catch (_) { worldRevenueMult = 1; }
    for (let i = 0; i < Math.max(1, Number(opts.months) || 1); i++) {
      temp.month++;
      if (temp.month > 12) { temp.month = 1; temp.year++; }
      pl = computeBusinessMonthFull(temp, biz, { ...(FOOTFALL_TRADES.has(String(bp.id)) ? { varianceOff: true } : {}), worldRevenueMult });
    }
    if (!pl) return null;
    return {
      revenue: Math.round(pl.revenue || 0), costs: Math.round(pl.costs || 0), net: Math.round(pl.net || 0),
      wages: Math.round(pl.wages || 0), rent: Math.round(pl.rent || 0), manager: Math.round(pl.manager || 0), employerCosts: Math.round(pl.employerCosts || 0),
      goods: Math.round(pl.goods || 0), staffSavings: Math.round(pl.staffSavings || 0),
      staff: (biz.staff || []).length, steady
    };
  } catch (e) { return null; }
  finally { launchPreviewState.depth--; }
}

/* v554 — the launch screen's figures come from here: the same settlement the month runs. */
registerLaunchQuote((S, bp, opts = {}) => launchMonthPreview(S, bp, opts));
/* v836 - the settlement lends its month to the launch, so a launch can ask what the shop it just built could serve without
   this module being imported back into businessEngine. */
registerMonthRunner((S, biz, opts = {}) => computeBusinessMonthFull(S, biz, opts || {}));

/* v643 - WHAT A BIG CLIENT WOULD ADD, MEASURED ON THE MONTH. The next month of one business, settled on two copies of the life,
   with and without the client's standing lever. The card prints this takings difference and the effect writes the same lever, so the
   promise and the settled month are one figure. Nothing is written to the real state. */
export function bigClientQuote(S, bizId, mult) {
  try {
    const T = cloneForPreview(S); if (!T) return null;
    T.quoteMode = true;
    const b = (T.career.businesses || []).find(x => x && x.id === bizId); if (!b) return null;
    T.month++; if (T.month > 12) { T.month = 1; T.year++; }
    const idx = T.year * 12 + T.month;
    if (Number(mult) !== 1) b.standingClient = { mult: Number(mult), fromIdx: idx, untilIdx: idx + 11 };
    const pl = computeBusinessMonthFull(T, b);
    return pl ? { takings: Math.round(Number(pl.revenue) || 0), net: Math.round(Number(pl.net) || 0) } : null;
  } catch (e) { return null; }
}
globalThis.__wlBigClientQuote = bigClientQuote;

/* v664 — THE FORECAST ON A SHOP'S CARD IS ONE STEADY-STATE MONTH, NOT THE OPENING RAMP, AND IT IS THE MONTH THE ENGINE WOULD
   SETTLE. Parent ruling, 4 Dec 2026: a launch's forecast quotes a steady-state month built on the repeat rate a settled shop
   reaches, with the study cited here, and it is produced by the same settlement the game runs on a copy of the state - one
   function per figure, so the card cannot drift from the till.
   THE REPEAT RATE. A settled coffee shop keeps about 84 in every 100 customers and a fine-dining room about 70, with 50 for
   retail (Handground / Five Stars loyalty study, 2016-03-31); the academic series that follows shops from opening puts the
   settled figure at 82.6 per cent, reached after trading above the steady state for the first months (Kennesaw State
   University, American Journal of Management 15(2), 2026-10-07, https://digitalcommons.kennesaw.edu/amj/vol15/iss2/5).
   The forecast therefore sets the repeat rate to 0.83 - the settled 82.6 rounded to the hundredth the engine stores - and
   settles one month, so it quotes the month the shop settles into rather than the ramp that precedes it.
   WHAT IT RETURNS. revenue, costs, net, units and the chain the month ran on, plus warnings computed from the numbers
   themselves and not from a list of districts: a month that does not cover its costs says so, and a month that keeps less
   than a tenth of its takings says the margin is thin. Measured on the launch rota (5 heads, cafe, full time and part time):
   Maadi full time loses money, Maadi part time keeps a thin margin, and Smouha part time does not cover its costs - the three
   warnings the owner asked for, produced by the rule rather than hard-coded to those districts.
   A PART-TIME SHOP IS FORECAST AS PART TIME: the mode is read off the shop, so the same call prices both. */
export function forecastSteadyMonth(S, biz) {
  if (!S || !biz || !biz.id) return null;
  const S2 = cloneForPreview(S);
  if (!S2) return null;
  /* v862 - a forecast is a quote */
  S2.quoteMode = true;
  const b2 = (S2.career && Array.isArray(S2.career.businesses)) ? S2.career.businesses.find((x) => x && x.id === biz.id) : null;
  if (!b2) return null;
  const repeat = 0.83;
  b2.repeatRate = repeat;
  /* Weak-area slice A: a steady month is not the opening ramp (the ruling above), so the copy's opening
     is backdated past the ramp's year. Without this the forecast inherited the first month's half trade
     once the ramp actually reached the demand chain, and the card's steady row quoted about half the
     month the shop settles into. Only the copy moves; rent, rota and shelf are the shop's own. */
  const rampNow = openingRampShare(S, biz);
  if (b2.premises && Number.isFinite(Number(b2.premises.rentedYear))) b2.premises.rentedYear = Number(b2.premises.rentedYear) - 2;
  if (Number.isFinite(Number(b2.foundedYear))) b2.foundedYear = Number(b2.foundedYear) - 2;
  /* The opening shelf is bought for the ramped first month, so a steady month settled on it is
     stock-bound at about the ramp share of its door (measured Saudi 2025 cafe: shelf 8,607 units
     against 13,630 wanted, steady takings quoted 98,047 against a year-two average of 136,997).
     A settled shop restocks to its settled door, so the copy's shelf is scaled back up by the ramp
     it was sized under. Only the copy moves. */
  if (rampNow > 0 && rampNow < 1 && b2.shelf && typeof b2.shelf === 'object') {
    for (const id of Object.keys(b2.shelf)) b2.shelf[id] = Math.round((Number(b2.shelf[id]) || 0) / rampNow);
  }
  /* the month it settles into is the month it would settle now: the same rent, the same rota, the same shelf */
  const pl = computeBusinessMonthFull(S2, b2, { varianceOff: true });
  if (!pl) return null;
  const revenue = Math.round(Number(pl.revenue) || 0), costs = Math.round(Number(pl.costs) || 0), net = Math.round(Number(pl.net) || 0);
  const district = String(biz.district || (biz.premises && biz.premises.district) || '');
  const partTime = String(biz.mode || '') === 'part_time';
  const where = `${district || 'this district'} ${partTime ? 'part time' : 'full time'}`;
  const warnings = [];
  if (net < 0) warnings.push(`At ${where} this shop does not cover its costs: ${Math.abs(net).toLocaleString('en-US')} short in a month.`);
  else if (revenue > 0 && net / revenue < 0.1) warnings.push(`At ${where} the profit left is thin: ${Math.round((net / revenue) * 1000) / 10} in every 100 of takings is left.`);
  const units = Array.isArray(pl.items) ? Math.round(pl.items.reduce((n, i) => n + (Number(i.units) || 0), 0)) : 0;
  return { revenue, costs, net, units, wages: Math.round(Number(pl.wages) || 0), rent: Math.round(Number(pl.rent) || 0), manager: Math.round(Number(pl.manager) || 0), repeatRate: repeat, district, partTime, chain: pl.chain || null, warnings };
}

/* v672 - THE WORDS A LAUNCH ROW PRINTS (v673: the old "takings 60%" was wrong for a counter-bound shop, the gym's demand is cut to 0.6 but its sold items to 0.816, because the staff on the counter set the month) NEXT TO ITS FIGURE (parent ruling, 4 Dec 2026). The row's figure is the FIRST SETTLED MONTH of that
   way of running the shop (launchPreviewMonth, v523 pins it to the unit), not the steady month the district cards quote
   (forecastSteadyMonth, repeat 0.83). Each says which it is, so nobody reads one as the other. businessScreens.js calls this:
   `${launchRowWords(mode).figure}` after the row's <strong> figure, and `${launchRowWords(mode).partTime}` in place of the old
   "wages 45% of the full-time bill" text, which v669's one-cut ruling made untrue (part time hires a smaller rota and pays it as hired). */
export function launchRowWords(mode) {
  return {
    figure: 'first month',
    steady: 'a steady month',
    /* OLD WORDING, EDITED (11 Dec 2026): "fewer owner hours and a smaller rota, takings follow what the counter can serve".
       That was true while part time cut the trade; since v806 the cut applies only where nobody is behind the counter, and
       since 11 Dec 2026 a covered roster is paid as hired too, so on a staffed shop part-time costs no trade at all. The row
       now carries the sentence that names which shop it is (partTimeOwnerHoursLine), so the label no longer guesses. */
    partTime: mode === 'part_time' ? 'fewer owner hours' : ''
  };
}
