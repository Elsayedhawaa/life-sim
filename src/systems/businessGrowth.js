import{equipmentLeaseClose}from'./companyEquipment.js';
import { businessSalvage } from '../data/businessValuation.js';
import { companyRunway } from './companyConstruction.js';
import { lastSettledNet } from './settledMonths.js'; /* v624 - the last settled month, whichever record holds it */ /* v586 - one runway for a company, read by its card and its portfolio row */
/* ============================================================================
   World Life 2.0 — Business Growth (v2.17 W2: §3 outcome distribution +
   §6 expansion — a store becomes a chain/group).

   What lives here, and nowhere else:
   - BRAND VALUE (biz.brandValue): a real number. It starts at 1,000 (the
     name alone is worth something, but exactly 1,000 moves NO revenue —
     a new business settles exactly like a v2.16 one, so the old exact
     fold tests still pass). A profitable month adds 50 + 2% of the net;
     a losing month takes 25 + 1% of the loss. Scandals take a chunk
     through brandDamage() (W5 / the coordinator call it when something
     real happens — a bad franchisee, an embezzlement story). Brand
     moves revenue: brandRevenueMult = 1 + clamp(brand above 1,000,
     0, 50,000) / 100,000 — +1% of revenue per 1,000 of brand above the
     start, capped at +50%. Once the business is a group, the brand
     that moves revenue is the GROUP's brand (parent + every branch,
     each counted above its own 1,000 start) — brand compounds across
     the group.
   - BREAKOUT: a business that is good — level 6+, 6 profitable months
     in a row, 65% repeat customers, an average staff skill of 60+,
     brand value 5,000+ — breaks out and becomes a GROUP (formGroup).
     Levels have no ceiling any more (businessEngine.js: the maxLevel 5
     cap is gone as a ceiling; the W1 level gate — months in business +
     consecutive profitable months + average staff skill — still gates
     every single level, it just never stops at 5).
   - THE GROUP (biz.group): a head office (real monthly cost, 2 staff),
     a regional manager (real salary, real effect on EVERY branch), a
     supply chain (buying in bulk cuts the per-unit cost — the base
     other-costs line — for EVERY branch, measured). The parent pays
     the head-office cost and the regional manager's wage as real P&L
     lines; the branches pay nothing for them, they just gain.
   - DISTRESS + DEATH: retainedEarnings += net every settled month, so
     equity = capitalInvested + retainedEarnings is the business's real
     worth, and months of losses eat it. Two losing months in a row put
     the business at risk (stage 1, plain words). Three losing months,
     or equity under a quarter of everything ever put in, is the second
     warning — it names the cause and the way out. Death comes when the
     equity is gone in a losing month, or the debts are bigger than
     everything ever put in. The death is in-place: biz.dead = true,
     biz.deathCause is a plain-words string, staff are let go with
     severance through fireAllStaff, salvage (half the capital left)
     pays the business debt first and the rest lands in personal cash,
     and the journal says what happened in plain words. (The old
     miss-3 closure in the settlement removes the record instead;
     closeBusiness in businessEngine.js stamps the same dead/deathCause
     on that path, so W5 reads one contract either way.)
   - MARKET SHOCKS: the fold rolls once a month (only from the
     business's second settled month — a new business's first month is
     its opening, and the old exact fold tests measure that month).
     The roll is a HASH of (business id, month index), NOT a draw
     from the shared rng stream — a shock must never shift the wave
     sequence other systems measure (that is what broke v214's
     unmanaged-decay check: one extra draw moved every later wave).
     Twin lives with the same business and the same months therefore
     face the same shocks — same luck, different management.
     Under 1.5% a severe month (revenue x0.50, plus something breaks —
     25% of monthlyCost), under 7.5% a market slump starts (3 months at
     revenue x0.75). A losing month also wears the team down (morale
     -3 each, for a business that is actually being run — an unmanaged
     business already loses 6 a month to the unmanaged decay, and the
     fold does not double-count it) — a bad month can cascade: losses
     -> morale falls -> revenue falls -> more losses.
   - monthEffects (the W3/W4 contract): biz.monthEffects is a plain
     object stamped by role/operation actions. The fold reads it,
     applies it and clears it. See readMonthEffects() for the fields
     and defaults; the application order is documented in
     businessMonthly.js step 9.7 (after every other fold, just before
     the final identity) and in the W2 report.

   Render: renderGroupHtml / renderBrandHtml are delivered here (views.js
   is NOT touched — the coordinator wires them in; the exact insertion
   points are in the W2 report and at the bottom of this file).
   ========================================================================== */

import { rand, clamp, hashSeed } from '../core/rng.js';
import { nextId, recordJournal, recordJournalCapped, walletMove, recordLedgerEntry, ensureExtendedState, queueScene } from '../core/schema.js';
import { getCountry, formatMoney, aboutMoney } from '../data/countries.js';
import { pickFirstName, pickFamilyName, pickFullName } from '../data/names.js';
import { monthsInBusiness, consecutiveProfitableMonths, averageStaffSkill, businessMonthIndex, settleBusinessExitDebt, closedBusinessPayChoices, ventureWageScale, ventureEraFactor } from './businessEngine.js';
import { convertCurrency } from '../data/economy.js';
import { fireAllStaff, monthlyMidSalary } from './businessStaff.js';
import { accountBalance } from './companyConstruction.js';

/* ------------------------------------------------------------------ *
   Constants — every formula in this file is one of these, so a test
   can read the number it is measuring against.
   ------------------------------------------------------------------ */
export const BRAND_START_VALUE = 1000;
export const BRAND_PROFIT_BASE = 50;
export const BRAND_PROFIT_SHARE = 0.02;
export const BRAND_LOSS_BASE = 25;
export const BRAND_CUSTOMER_SHARE = 0.02;
export const BRAND_LOSS_SHARE = 0.01;
export const BRAND_REVENUE_DIVISOR = 100000; /* +1% revenue per 1,000 brand above the start */
export const BRAND_REVENUE_CAP_ABOVE_START = 50000; /* revenue effect caps at +50% */
export const BREAKOUT_MIN_LEVEL = 6;
export const BREAKOUT_MIN_PROFITABLE_MONTHS = 6;
export const BREAKOUT_MIN_REPEAT_RATE = 0.65;
export const BREAKOUT_MIN_STAFF_SKILL = 60;
export const BREAKOUT_MIN_BRAND_VALUE = 5000;
export const SUPPLY_CHAIN_BASE_DISCOUNT = 0.10;
export const SUPPLY_CHAIN_PER_BRANCH = 0.02;
export const SUPPLY_CHAIN_PER_WAREHOUSE = 0.05;
export const SUPPLY_CHAIN_MAX_DISCOUNT = 0.25;
export const REGIONAL_MANAGER_WAGE_MULT = 1.5; /* x the country's mid monthly salary */
export const REGIONAL_MANAGER_BASE_PCT = 0.05; /* +5% revenue on every branch, before skill */
export const HEAD_OFFICE_REV_SHARE = 0.03; /* head office costs 3% of group monthly revenue... */
export const HEAD_OFFICE_STAFF = 2; /* ...and no less than one mid salary: a manager + an admin */
export const SHOCK_SEVERE_CHANCE = 0.015; /* 1.5% of months: revenue x0.50 + something breaks */
export const SHOCK_SLUMP_CHANCE = 0.075; /* cumulative: under 7.5% a 3-month slump starts */
export const SHOCK_SLUMP_MONTHS = 3; /* slump length, including the month it starts */
export const SHOCK_SEVERE_REV_MULT = 0.5;
export const SHOCK_SLUMP_REV_MULT = 0.75;
export const SHOCK_BREAKDOWN_SHARE = 0.25; /* breakdown costs 25% of monthlyCost */
export const LOSING_MONTH_MORALE_DROP = 3; /* a losing month wears the team down */
export const DISTRESS_STAGE1_LOSING_MONTHS = 2; /* at risk after 2 losing months in a row */
export const DISTRESS_STAGE2_LOSING_MONTHS = 3; /* second warning after 3 */
export const DISTRESS_STAGE2_EQUITY_SHARE = 0.25; /* ...or equity under a quarter of capital put in */

/* ------------------------------------------------------------------ *
   State — one place that makes sure every growth field exists.
   normalizeBusiness (businessEngine.js) sets the same defaults for
   any business that never passes through here.
   ------------------------------------------------------------------ */
export function ensureGrowthState(S, biz) {
  if (!biz || typeof biz !== 'object') return null;
  if (typeof biz.brandValue !== 'number' || Number.isNaN(biz.brandValue)) biz.brandValue = BRAND_START_VALUE;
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
  return biz;
}

/* ------------------------------------------------------------------ *
   The group: parent + branches. A branch never has its own group —
   it belongs to its parent's.
   ------------------------------------------------------------------ */
export function groupParent(S, biz) {
  if (!biz) return null;
  if (!biz.isBranch) return biz;
  const parent = (S.career?.businesses || []).find(b => b && b.id === biz.parentBusinessId);
  return parent || biz;
}

export function groupMembers(S, biz) {
  const parent = groupParent(S, biz);
  if (!parent) return biz ? [biz] : [];
  const branches = (S.career?.businesses || []).filter(b => b && b.isBranch && b.parentBusinessId === parent.id);
  return [parent, ...branches];
}

export function groupMonthlyRevenue(S, biz) {
  return groupMembers(S, biz).reduce((sum, b) => sum + (Number(b.monthlyRev) || 0), 0);
}

/* Brand above the 1,000 start, summed over the whole group — that is
   the number that moves revenue. A single ungrouped business is just
   its own brand above 1,000. */
export function groupBrandAboveStart(S, biz) {
  return groupMembers(S, biz).reduce((sum, b) => {
    const v = Number(b.brandValue ?? BRAND_START_VALUE);
    return sum + Math.max(0, v - BRAND_START_VALUE);
  }, 0);
}

export function groupBrandValue(S, biz) {
  return groupMembers(S, biz).reduce((sum, b) => sum + (Number(b.brandValue ?? BRAND_START_VALUE) || 0), 0);
}

/* Revenue multiplier from brand: 1 + (brand above start, capped at
   50,000) / 100,000. A new business (brand 1,000) gets exactly 1.00. */
export function brandRevenueMult(S, biz) {
  const above = clamp(groupBrandAboveStart(S, biz), 0, BRAND_REVENUE_CAP_ABOVE_START);
  return 1 + above / BRAND_REVENUE_DIVISOR;
}

/* ------------------------------------------------------------------ *
   Regional manager — hired when the group forms. One salary, paid by
   the parent as a real P&L line; the effect lands on EVERY member of
   the group, branches included: revenue x (1 + 0.05 + skill/1000).
   Skill 70 -> +12%; skill 85 -> +13.5%.
   ------------------------------------------------------------------ */
export function regionalManagerOf(S, biz) {
  const parent = groupParent(S, biz);
  return (parent && parent.group && parent.group.regionalManager) || null;
}

export function regionalManagerRevenueMult(S, biz) {
  const rm = regionalManagerOf(S, biz);
  if (!rm) return 1;
  return 1 + REGIONAL_MANAGER_BASE_PCT + (Number(rm.skill) || 0) / 1000;
}

export function regionalManagerWage(S, biz) {
  const rm = regionalManagerOf(S, biz);
  return rm ? Math.max(0, Math.round(Number(rm.wage) || 0)) : 0;
}

/* Head office: max(one mid monthly salary, 3% of the group's monthly
   revenue), 2 staff (an office manager and an admin). Paid by the
   parent as a real P&L line — the branches pay nothing for it. */
export function headOfficeCost(S, biz) {
  const parent = groupParent(S, biz);
  if (!parent || !parent.group) return 0;
  const mid = monthlyMidSalary(S, parent.country || S.country);
  return Math.max(Math.round(mid), Math.round(groupMonthlyRevenue(S, parent) * HEAD_OFFICE_REV_SHARE));
}

/* ------------------------------------------------------------------ *
   Supply chain — buying in bulk cuts the per-unit cost (the base
   other-costs line) for EVERY member of the group:
   discount = 0.10 + 0.02 per branch + 0.05 per warehouse, capped 0.25.
   A group with no branches yet still buys in bulk for the parent
   alone (10%); each branch and each warehouse deepens the discount.
   ------------------------------------------------------------------ */
export function computeBulkDiscount(branchCount, warehouseCount) {
  return Math.min(
    SUPPLY_CHAIN_MAX_DISCOUNT,
    SUPPLY_CHAIN_BASE_DISCOUNT + SUPPLY_CHAIN_PER_BRANCH * branchCount + SUPPLY_CHAIN_PER_WAREHOUSE * warehouseCount
  );
}

export function supplyChainDiscount(S, biz) {
  const parent = groupParent(S, biz);
  if (!parent || !parent.group) return 0;
  const members = groupMembers(S, parent);
  const branches = members.slice(1);
  const warehouses = branches.filter(b => b.branchType === 'warehouse').length;
  return computeBulkDiscount(branches.length, warehouses);
}

/* ------------------------------------------------------------------ *
   Brand: grows with profitable months, falls with bad months.
   Returns the signed change, so the fold can show it on the P&L.
   ------------------------------------------------------------------ */
/* v2.21 — the brand's money unit. The brand gain is 2% of the month's net,
   and the 1,000 start, 5,000 breakout and 50,000 cap were tuned on Egypt's
   numbers. The net is in LOCAL currency, so a yen or lira business gained
   brand 50-100 times faster and hit the +50% revenue cap in its first year
   (measured: a manager-run cafe, brand 267,761 after 12 months in Japan,
   5,285 in Egypt, 3,478 in the USA). The net is now divided by how many
   local units equal one Egypt-wage Egyptian pound (FX x the wage scale the
   venture rows already use), so the brand grows at the same pace relative to
   local pay everywhere. Egypt's unit is exactly 1: its numbers do not move.
   GAME DESIGN: applies to new brand gains only; a brand already earned in
   an old save keeps its value. An unusable ratio falls back to 1. */
export function brandMoneyUnit(S, biz) {
  const cid = (biz && biz.country) || S.country;
  const year = Number(S.year) || 2026;
  try {
    const fx = convertCurrency(1, 'egy', cid, year);
    const unit = fx * ventureWageScale(cid, year) * ventureEraFactor(year);
    return Number.isFinite(unit) && unit > 0 ? unit : 1;
  } catch (e) { return 1; }
}
/* v664 - BRAND IS RECOGNITION, AND RECOGNITION FOLLOWS THE CUSTOMERS THE SHOP ACTUALLY SERVED, WITH SATISFACTION AS THE
   MODIFIER. Parent ruling, 4 Dec 2026: a shop can make a lot of money from a few customers at high prices and must not look
   famous for it. The old rule grew brand by 2 per cent of the month's net, so a high-price, low-volume year in Japan earned
   four times Turkey's profit and twice its brand (measured: jpn 3,630 against tur 7,691 on the same fixture).
   THE NEW RULE, for a shop launched with brandCustomersV664: the month's brand gain is BRAND_CUSTOMER_BASE plus
   BRAND_CUSTOMER_SHARE of the items it handed over, multiplied by a satisfaction modifier read off the shop's own quality
   (50 is neutral, 1.5 caps a superb shop, 0.5 floors a poor one). Money is not in the figure at all, so an expensive shop
   with few customers gains slowly, which is the point. A month that loses money does not shrink the name: recognition does
   not un-happen because a month was unprofitable; a scandal still takes its chunk through brandHit, and the old profit rule
   still governs every shop that was on the books before this change, so no existing save moves.
   CALIBRATION, design estimate (mine, 4 Dec 2026): base 50 and share 0.02 put a 3,000-item month at about 110 a month,
   against the roughly 115 the old rule gave a shop netting 3,269 - the same pace at the same scale, moved onto customers. */
export function applyBrandMonth(S, biz, pl) {
  if (biz && biz.brandCustomersV664 === true) {
    const served = Array.isArray(pl?.items)
      ? pl.items.reduce((n, i) => n + (Number(i.units) || 0), 0)
      : (Number(pl?.unitsMonth) || 0);
    const quality = Number(biz.quality ?? 50);
    const sat = Math.max(0.5, Math.min(1.5, (Number.isFinite(quality) ? quality : 50) / 50));
    /* v664 - NO MONTHLY BASE. Parent ruling, 4 Dec 2026: a shop that serves nobody must not gain 50 a month forever, or a shop
       that never sells anything becomes famous for it. The month's gain is the items handed over times BRAND_CUSTOMER_SHARE,
       times satisfaction, and exactly zero when the shop served nobody. A new shop's name starts at BRAND_START_VALUE (1,000,
       the value every shop has launched with since the brand existed), set once at launch and not topped up month by month;
       from then on only customers add to it. */
    const delta = Math.round(Math.max(0, served) * BRAND_CUSTOMER_SHARE * sat);
    biz.brandValue = Math.max(0, Math.round((Number(biz.brandValue ?? BRAND_START_VALUE)) + delta));
    return delta;
  }
  const net = (Number(pl?.net) || 0) / brandMoneyUnit(S, biz);
  let delta = 0;
  if (net > 0) delta = BRAND_PROFIT_BASE + net * BRAND_PROFIT_SHARE;
  else if (net < 0) delta = -(BRAND_LOSS_BASE + Math.abs(net) * BRAND_LOSS_SHARE);
  delta = Math.round(delta);
  biz.brandValue = Math.max(0, Math.round((Number(biz.brandValue ?? BRAND_START_VALUE)) + delta));
  return delta;
}

/* A scandal takes a chunk out of the brand at once — called by W5 /
   the coordinator when something real happens (a bad franchisee, an
   embezzlement story in the news). The fold's monthly rule never
   calls this on its own. */
export function brandDamage(S, biz, amount, reason = 'a scandal') {
  ensureExtendedState(S);
  ensureGrowthState(S, biz);
  const hit = Math.max(0, Math.round(Number(amount) || 0));
  if (hit <= 0) return { ok: false, msg: 'No brand damage.' };
  const before = Number(biz.brandValue ?? BRAND_START_VALUE);
  biz.brandValue = Math.max(0, before - hit);
  recordJournal(S, `${biz.name} took a hit to its name, ${reason}, and its brand value fell from about ${aboutMoney(before, S.country)} to about ${aboutMoney(biz.brandValue, S.country)}.`, 'money');
  return { ok: true, before, after: biz.brandValue, hit };
}

/* ------------------------------------------------------------------ *
   Breakout — the five conditions, all real state. Returns the
   checklist so the card can show the player exactly what is missing.
   ------------------------------------------------------------------ */
export function breakoutCheck(S, biz) {
  const level = Number(biz.level) || 1;
  const profitable = consecutiveProfitableMonths(biz);
  const repeatRate = Number(biz.repeatRate ?? 0.5);
  const staffSkill = averageStaffSkill(biz);
  const brandValue = Number(biz.brandValue ?? BRAND_START_VALUE);
  const missing = [];
  if (level < BREAKOUT_MIN_LEVEL) missing.push(`level ${level}, breaking out needs level ${BREAKOUT_MIN_LEVEL}`);
  if (profitable < BREAKOUT_MIN_PROFITABLE_MONTHS) missing.push(`only ${profitable} profitable month${profitable === 1 ? '' : 's'} in a row, breaking out needs ${BREAKOUT_MIN_PROFITABLE_MONTHS}`);
  if (repeatRate < BREAKOUT_MIN_REPEAT_RATE) missing.push(`only ${Math.round(repeatRate * 100)}% repeat customers, breaking out needs ${Math.round(BREAKOUT_MIN_REPEAT_RATE * 100)}%`);
  if (staffSkill < BREAKOUT_MIN_STAFF_SKILL) missing.push(`the team's average skill is ${Math.round(staffSkill)}, breaking out needs ${BREAKOUT_MIN_STAFF_SKILL}`);
  if (brandValue < BREAKOUT_MIN_BRAND_VALUE) missing.push(`brand value about ${aboutMoney(brandValue, S.country)}, breaking out needs ${formatMoney(BREAKOUT_MIN_BRAND_VALUE, S.country)}`);
  return {
    ok: missing.length === 0,
    level, profitableMonths: profitable, repeatRate, staffSkill, brandValue,
    minLevel: BREAKOUT_MIN_LEVEL, minProfitableMonths: BREAKOUT_MIN_PROFITABLE_MONTHS,
    minRepeatRate: BREAKOUT_MIN_REPEAT_RATE, minStaffSkill: BREAKOUT_MIN_STAFF_SKILL,
    minBrandValue: BREAKOUT_MIN_BRAND_VALUE,
    missing
  };
}

/* Form the group. The parent becomes the flagship of a group with a
   head office, a regional manager (named, skilled 65–85, paid 1.5x
   the mid monthly salary) and a supply chain whose bulk discount is
   computed from the branches it already has. Once only. */
export function formGroup(S, biz) {
  ensureExtendedState(S);
  ensureGrowthState(S, biz);
  if (biz.isBranch) return { ok: false, msg: 'A branch cannot become a group. The parent business breaks out, and the branches belong to it.' };
  if (biz.group) return { ok: false, msg: `${biz.name} is already a group.` };
  const check = breakoutCheck(S, biz);
  if (!check.ok) {
    return { ok: false, check, msg: `${biz.name} is not ready to break out yet: ${check.missing.join('; ')}.` };
  }
  const countryId = biz.country || S.country;
  const gender = rand(S) < 0.5 ? 'f' : 'm';
  const rmName = pickFullName(countryId, gender, () => rand(S));
  const rmSkill = 65 + Math.floor(rand(S) * 21); /* 65–85 */
  const rmWage = Math.round(monthlyMidSalary(S, countryId) * REGIONAL_MANAGER_WAGE_MULT);
  const members = groupMembers(S, biz);
  const branches = members.slice(1);
  const warehouses = branches.filter(b => b.branchType === 'warehouse').length;
  const bulkDiscount = computeBulkDiscount(branches.length, warehouses);
  biz.group = {
    headOffice: {
      monthlyCostLocal: 0, /* priced on formation below, once the group exists */
      staff: HEAD_OFFICE_STAFF,
      city: biz.city || S.city,
      openedYear: S.year, openedMonth: S.month
    },
    regionalManager: { name: rmName, skill: rmSkill, wage: rmWage, hiredYear: S.year, hiredMonth: S.month },
    supplyChain: { bulkDiscount },
    formedYear: S.year, formedMonth: S.month
  };
  biz.group.headOffice.monthlyCostLocal = headOfficeCost(S, biz);
  biz.brokeOut = true;
  recordJournal(S, `${biz.name} has broken out. It is now a group. A head office opened in ${biz.group.headOffice.city} (${formatMoney(biz.group.headOffice.monthlyCostLocal, S.country)} a month, ${HEAD_OFFICE_STAFF} staff), ${rmName} runs the regions as regional manager (${formatMoney(rmWage, S.country)} a month. Every branch earns ${Math.round((regionalManagerRevenueMult(S, biz) - 1) * 100)}% more money taken in under them), and buying in bulk now cuts what every branch pays for stock by ${Math.round(bulkDiscount * 100)}%.`, 'milestone');
  return { ok: true, check, group: biz.group, msg: `${biz.name} broke out and is now a group. Head office, regional manager ${rmName}, and a supply chain cutting stock costs ${Math.round(bulkDiscount * 100)}% for every branch.` };
}

/* ------------------------------------------------------------------ *
   Distress + death.
   equity = capitalInvested + retainedEarnings: the business's real
   worth. Months of losses eat it; months of profit rebuild it.
   ------------------------------------------------------------------ */
export function losingStreak(biz) {
  const hist = Array.isArray(biz?.history) ? biz.history : [];
  let n = 0;
  for (let i = hist.length - 1; i >= 0; i--) {
    if ((Number(hist[i]?.net) || 0) < 0) n += 1;
    else break;
  }
  return n;
}

/* v624 - ONE OWNER FOR A BUSINESS'S RUNNING CAPITAL. The panel computed it, the closure rule computed it its own way, and
   the save kept a third figure written at opening and never touched again: progress._bizCapital[id].capital still read the
   capital a business was founded with, so Hawaa Tech's stored 6,357 sat next to a real -343,247 and two shops founded alike
   carried the same number. Every reader now asks this one function, and evaluateProgress writes its answer into the save so
   anything that reads the stored field reads the truth.
   What it is: for a construction company, the account it actually holds (v553); for a shop, the capital put in plus what the
   months kept, plus the stock on the shelf at cost (v575); for a software startup, the capital put in plus what the months
   kept. Unclamped on purpose: a business that has burned through its capital reads negative, because that is what happened,
   and the closure rule and the screen both need to see it. */
export function runningCapital(biz) {
  if (!biz) return 0;
  if (!biz.tech && biz.construction && biz.construction.treasury) return Math.round(accountBalance(biz));
  const shelf = biz.tech ? 0 : (Number(biz.shelfValueLocal) || 0);
  return Math.round((Number(biz.capitalInvested) || 0) + (Number(biz.retainedEarnings) || 0) + shelf);
}

export function businessEquity(biz) {
  /* v553 — THE RULE THAT CLOSES A BUSINESS READS THE SAME MONEY THE CARD PRINTS. A construction company's money is its
     account: capitalInvested stays at whatever it was founded with while money arrives as money moved in and as progress
     claims, so capitalInvested + retainedEarnings read 0 for a company holding 991,815 EGP. The closure rule read that 0
     and would close a company that had money in the bank as having nothing. Same source as the Cash row and the months
     line: accountBalance. */
  /* v624 - the closure rule reads the same running capital the panel prints (runningCapital above), so the two cannot
     disagree about whether a business still has money. */
  return runningCapital(biz);
}

/* v674 - A BUSINESS'S MONEY IS ITS OWN COUNTRY'S MONEY, IN ONE PLACE. A UK shop's capital is pounds: capitalInvested and
   retainedEarnings are kept in the shop's book (figuresCurrency || country), and the journal printed them with the home
   label, so Manchester read "only 279,829 EGP of its capital is left" for a balance of 279,829 GBP - about 1.48m EGP, 5.29x
   the figure on the line. progressEngine's stake panel already printed "291,274 GBP (1,540,142 EGP)" (v624); this is the
   same formatter, exported so the journal, the runway sentence and the stake panel read one owner and cannot name two
   units for one figure. A business in the home country is unchanged. */
export function businessOwnMoney(S, biz, n) {
  const own = String(biz?.figuresCurrency || biz?.country || S.country);
  const v = Number(n) || 0;
  if (own === S.country) return formatMoney(v, S.country);
  try {
    const home = convertCurrency(v, own, S.country, S.year);
    return `${formatMoney(v, own)} (${formatMoney(Math.round(home), S.country)})`;
  } catch (_) { return formatMoney(v, S.country); }
}

/* The cause, in plain words, from the state that is actually true.
   Priority: debts first, then a bad manager, then a decision that
   backfired, then customers leaving, then plain months of losses. */
export function distressCause(S, biz, pl) {
  const totalIn = Number(biz.totalCapitalIn ?? biz.capitalInvested) || 0;
  const debt = Number(biz.debtLocal) || 0;
  if (debt > 0 && debt >= totalIn) {
    /* v223 item 6 — debtLocal is BOOK money (v577: a shop abroad keeps its books in its own currency), so
       printing it under the household's label named a debt the figures never owed. Household figure first,
       the book figure and the rate in brackets; a home-currency shop prints exactly as before. */
    const bookCur = biz.figuresCurrency || biz.country || S.country;
    const curCode = (c) => { try { return getCountry(c).currency; } catch (_) { return String(c || '').toUpperCase(); } };
    const debtText = bookCur === S.country
      ? formatMoney(debt, S.country)
      : `${formatMoney(Math.round(convertCurrency(debt, bookCur, S.country, S.year)), S.country)} (${formatMoney(debt, bookCur)} at ${convertCurrency(1, bookCur, S.country, S.year).toFixed(4)} ${curCode(S.country)} to the ${curCode(bookCur)})`;
    return `debts of ${debtText} the business could not pay`;
  }
  const mgr = biz.manager;
  if (mgr && ((Number(mgr.skill) || 0) < 30 || (Number(mgr.loyalty) || 0) < 25)) {
    return `a manager who ran it into the ground (${escText(mgr.name || 'the manager')}, skill ${mgr.skill ?? '?'}, loyalty ${mgr.loyalty ?? '?'})`;
  }
  if (biz.lastCriticVerdict === 'pan') return 'a decision that backfired. A critic panned it and customers stayed away';
  if (biz.lastSupplierOutcome === 'failed') return 'a decision that backfired. A supplier failed to deliver and the shelves stood empty';
  if (biz.lastCompetitionResult === 'lost') return 'a decision that backfired. A rival won the customers it was chasing';
  /* v486 - A SHOP WITH NOBODY IN IT IS NOT A SHOP WHOSE CUSTOMERS LEFT. The repeat-rate branch read "only 40% come back"
     on a shop that had no staff at all: with nobody on the floor the month barely happens, the repeat rate collapses with
     it, and the journal then told him to win back customers who were never served. The month's own capacity rows are
     consulted first. When a post needed hours and had fewer, that is the cause, and it names the post and both figures so
     the fix (hire on the Team tab) is the obvious next move. The repeat-rate sentence keeps the genuine case: a shop that
     was staffed and whose customers really did stop returning. */
  const capacity = Array.isArray(pl?.capacity) ? pl.capacity : (Array.isArray(biz.lastPL?.capacity) ? biz.lastPL.capacity : []);
  const short = capacity.find(c => c && Number(c.neededHours) > 0 && Number(c.availableHours) < Number(c.neededHours));
  if (short) {
    const role = String(short.role || 'staff');
    const needed = Math.round(Number(short.neededHours) || 0);
    const had = Math.round(Number(short.availableHours) || 0);
    return had > 0
      ? `nobody was there to serve. The ${role} post needed ${needed} hours this month and had ${had}, so the shop sold almost nothing while its rent and bills went on`
      : `nobody was there to serve. The ${role} post needed ${needed} hours this month and had none, so the shop sold almost nothing while its rent and bills went on`;
  }
  if ((Number(biz.repeatRate ?? 0.5)) < 0.25) {
    return `customers stopped coming back. Only ${Math.round((Number(biz.repeatRate ?? 0.5)) * 100)}% return`;
  }
  return 'months of losses that ate all its capital';
}

/* One monthly check, called by the fold after the P&L settles (first
   fold of the month only). Warns twice before it kills: stage 1 after
   2 losing months in a row, stage 2 after 3 losing months or equity
   under a quarter of the capital put in. Death when the equity is
   gone in a losing month, or the debts are bigger than everything
   ever put in. A profitable month clears the distress — and says so. */
export function checkDistressAndDeath(S, biz, pl) {
  /* NPC-owned companies close through the estate writer's three misses, not the player's household-cover rule. */
  if (S && S.isNpcEstateShadow) return { died: false, stage: Number(biz && biz.distressStage) || 0, streak: biz ? losingStreak(biz) : 0 };
  if (!biz || biz.dead) return { died: false, alreadyDead: !!biz.dead };
  const net = Number(pl?.net) || 0;
  const streak = losingStreak(biz);
  if (net > 0) {
    if ((biz.distressStage || 0) > 0) {
      biz.distressStage = 0;
      recordJournal(S, `${biz.name} made a profit again. The danger has passed for now, but the capital it burned is gone.`, 'money');
    }
    return { died: false, stage: 0, streak };
  }
  if (net === 0) return { died: false, stage: Number(biz.distressStage) || 0, streak };
  /* A losing month. */
  /* v889 - THE MAN BEHIND THE SHOP DECIDES, NOT THE SHOP'S BALANCE (parent ruling, 7 Dec 2026). This killed a business the
     moment its own equity went to zero, and on a catalogue shop that equity is its STOCK FLOAT (v575/v578: the shelf and the
     stock that left it, with the month's net paid by the household), so it said nothing about whether the owner could carry the
     shop. Measured Egypt Cairo retail, seed 11, full time self, 6bn in household cash and no debt: the 750 m2 shop died in
     month two with equity -565,002 because its month lost 541,329 against 500,000 of capital, while the household had paid
     every penny of those losses and was never asked. The same fixture at 250 m2 and 500 m2 did not die, and GBR 750 died in
     month five and Germany 750 in month five - the rule fires wherever one month's loss is bigger than the shop's own capital,
     which is a fact about the capital, not about the man.
     The burn is what the household has to find each month to keep the shop open; the cover is how many months of it the
     household could pay. Stage 1 under three months of cover, stage 2 under one, and the shop closes only when the household
     cannot cover the month at all - no silent verdict, and no death for a player who is solvent. */
  const burn = Math.max(0, -net);
  const householdCash = Math.max(0, Number(S.money && S.money.cash) || 0);
  const coverMonths = burn > 0 ? householdCash / burn : Infinity;
  biz.distressBurn = Math.round(burn);
  biz.distressCoverMonths = Number.isFinite(coverMonths) ? Math.round(coverMonths * 10) / 10 : null;
  biz.distressCoverCost = Math.round(burn);
  const catchUpActive = Number(biz.fate && biz.fate.bankCatchUpUntil) >= (Number(S.year) || 0) * 12 + (Number(S.month) || 0);
  if (burn > 0 && coverMonths <= 0 && !catchUpActive && (businessEquity(biz) <= 0 || (biz.distressStage || 0) >= 2)) {
    /* v889 - THE CAUSE SAYS WHAT HAPPENED UNDER THIS RULE. distressCause still spoke of capital being eaten, which is the old
       rule's story; the shop closed because the household had nothing left to cover the month, and that is what it says.
       A shop with equity left gets its stage-2 warning first (below), and a bank catch-up window pauses closure:
       the missed-bill loop owns those closures, with its own warning before the third miss. */
    const cause = `your money could not cover the ${businessOwnMoney(S, biz, burn)} a month it was losing`;
    const killed = killBusiness(S, biz, cause);
    return { died: true, cause, stage: 2, streak, ...killed };
  }
  const equity = businessEquity(biz);
  const totalIn = Number(biz.totalCapitalIn ?? biz.capitalInvested) || 0;
  const debt = Number(biz.debtLocal) || 0;
  const debtUnpayable = debt > 0 && debt >= totalIn;
  if (burn > 0 && coverMonths < 1) {
    if ((biz.distressStage || 0) < 2) {
      biz.distressStage = 2;
      const cause = distressCause(S, biz, pl);
      recordJournal(S, `${biz.name} is in serious trouble, ${cause}. It is losing ${businessOwnMoney(S, biz, burn)} a month and your own money covers ${biz.distressCoverMonths === null ? 'none of it' : `${biz.distressCoverMonths} month${biz.distressCoverMonths === 1 ? '' : 's'} of it`}. Clearing it takes ${businessOwnMoney(S, biz, burn)} a month: put money in, cut costs, sell it, or close it now. If nothing changes it will close when your money cannot cover a month.`, 'money');
    }
    return { died: false, stage: 2, streak };
  }
  /* v889 - STAGE 1 FIRES ON THE COVER, NOT ON A STREAK. Three months of cover is the first warning; it used to need a run of
     losing months, so a shop that had just started losing got no word at all until the money was nearly gone. */
  if (burn > 0 && coverMonths < 3) {
    if ((biz.distressStage || 0) < 1) {
      biz.distressStage = 1;
      recordJournal(S, `${biz.name} has lost money ${streak} month${streak === 1 ? '' : 's'} in a row. It is losing ${businessOwnMoney(S, biz, burn)} a month and your own money covers ${biz.distressCoverMonths === null ? 'none of it' : `${biz.distressCoverMonths} month${biz.distressCoverMonths === 1 ? '' : 's'} of it`}. Cut costs, change the prices, or put money in before that runs out.`, 'money');
    }
    return { died: false, stage: 1, streak };
  }
  return { died: false, stage: Number(biz.distressStage) || 0, streak };
}

/* v576 - A BUSINESS THAT LOSES MONEY HAS TO COST SOMEBODY MONEY, AND A BUSINESS NOBODY IS PAYING FOR CANNOT RUN FOREVER.
   This runs AFTER the month has settled, so the money has already moved on the books that own it: a construction company's
   month settles into its own account, and a startup's loss comes out of its reserve first. What this decides is only the
   part no fund could cover, and what happens when that keeps happening: one warning, a second warning, then a closure that
   says why. It never moves money itself, so no month can be charged twice. */
export function checkFundingAfterMonth(S, biz, pl) {
  if (!biz || biz.dead || !pl) return pl;
  const tech = !!biz.tech;
  const company = !tech && !!(biz.construction && biz.construction.treasury);
  if (!tech && !company) return pl; /* shops keep checkDistressAndDeath */
  const nowIdx = (S.year || 0) * 12 + (S.month || 0);
  if (biz.fundingAppliedMonth === nowIdx) return pl;
  biz.fundingAppliedMonth = nowIdx;
  const net = Math.round(Number(pl.net) || 0);
  if (net >= 0) {
    if ((biz.fundingStage || 0) > 0) {
      biz.fundingStage = 0;
      biz.fundingShortfall = 0;
      recordJournal(S, `${biz.name} is paying for itself again. The funding warning is cleared.`, 'money');
    }
    return pl;
  }
  const loss = -net;
  const fundWord = tech ? 'reserve' : 'account';
  const fund = tech ? Math.max(0, Math.round(Number(biz.tech.reserve) || 0)) : Math.max(0, accountBalance(biz));
  const unpaid = tech ? Math.max(0, Math.round(Number(biz.tech.arrears) || 0))
    : Math.max(0, Math.round(Number(biz.construction.treasury.arrears) || 0));
  /* What the month could not pay. A startup records its own unfunded part on the month; a company's account says so by
     being empty with arrears standing against it. */
  const unfunded = tech ? Math.max(0, Math.round(Number(pl.unfunded) || 0))
    : (fund <= 0 && loss > 0 ? loss : unpaid);
  if (unfunded <= 0) {
    if ((biz.fundingStage || 0) > 0) { biz.fundingStage = 0; biz.fundingShortfall = 0; }
    return pl;
  }
  const stage = Math.min(3, (Number(biz.fundingStage) || 0) + 1);
  biz.fundingStage = stage;
  biz.fundingShortfall = unfunded;
  /* v674 - the shortfall and the fund are the business's own money, in its own book (see businessOwnMoney). */
  const monthly = businessOwnMoney(S, biz, unfunded);
  const held = businessOwnMoney(S, biz, fund);
  if (stage === 1) {
    recordJournal(S, `${biz.name} cannot cover its month: ${monthly} of it has no fund behind it, and its ${fundWord} holds ${held}. Put money in, or shut it down: if nothing is put in, it closes on its own.`, 'money');
  } else if (stage === 2) {
    recordJournal(S, `${biz.name} still cannot cover its month. This is the second warning: ${monthly} short and its ${fundWord} holds ${held}. One more month like this and it closes.`, 'money');
  } else {
    return { ...pl, ...(killBusiness(S, biz, `closed for want of funding. It was ${monthly} short a month and its ${fundWord} held ${held}`) || {}) };
  }
  return pl;
}

/* v532 — HOW MANY MONTHS OF CAPITAL ARE LEFT, in one place so the card, the notice and the test read the same figure.
   The rule that closes a business is the equity one: capital in plus retained earnings, and a losing month that leaves it at
   or below zero ends it. So the runway is that equity divided by the average monthly loss of the last settled months (up to
   six). A business that made money last month has no countdown and returns months: null. */
export function businessRunway(S, biz) {
  if (!biz || biz.dead) return { months: null, equity: 0, lossPerMonth: 0, losing: false };
  /* v532 — a software startup burns its funding reserve first and shared cash after that, so the money it has left is those
     two, not the capital line of a shop. Same function, same rule, one figure for the tech card and the stake panel. */
  const tech = !!biz.tech;
  /* v553 — A CONSTRUCTION COMPANY'S MONEY IS ITS ACCOUNT, NOT ITS CAPITAL LINE. Its money arrives as money moved in
     (treasury.paidIn) and as progress claims, and capitalInvested stays at whatever it was founded with, so
     capitalInvested + retainedEarnings read 0 while 991,815 EGP sat in the account: the card called a company with a
     million pounds in the bank "0 months of money left ... against 0 EGP". This reads accountBalance, the same figure
     the Cash row prints. */
  const company = !tech && !!(biz.construction && biz.construction.treasury);
  /* v576 - A STARTUP'S MONEY IS ITS RESERVE, NOT HIS HOUSEHOLD CASH. The runway used to add his cash to the reserve, so a
     startup with nothing left and no fund behind it read "78 months left" against 882,425 of his own money, and every
     month's loss was booked as negative retained earnings that nothing ever paid. A business that loses money has to cost
     somebody money: the reserve is what funds it, and when the reserve is gone the screen says so and he decides. */
  /* v586 — ONE RUNWAY FOR A COMPANY. The portfolio row used to divide the account by the average loss of the generic
     business history while the company's own card divided it by last month's wages and bills, so one company showed
     25 months on one screen and 17 on the other. A construction company now reads the company's own runway, the same
     function its card reads, and that runway names the bills and the build instalment in its burn. */
  /* v624 - ONE RUN-RATE FOR EVERY BUSINESS, AND IT IS LAST MONTH. The home block averaged the losing months of the last six
     while the Enterprises screen printed the last completed month's net, so one business read 13,176 on one screen and
     12,343 on the other (Tech) and 226,390 against 11,109 (Construction). The sentence is forward-looking, so the run rate
     is the last settled month's net, and the months left follow from that same number by definition.
     A construction company keeps its own account as its capital (v553) and its bills and build instalment are still named
     for the card, but its loss line is the month it actually settled like every other business. */
  /* v624 - THE LAST SETTLED MONTH, WHICHEVER RECORD HOLDS IT. The treasury ledger can stop a month short of the month
     statement, and on his save it did: the ledger ended at April (-11,109) while May settled at -15,068, so the home
     block read the month before last. settledMonths.js reads the newest dated row across the ledger, the generic
     history and the month statement, so a missing row cannot move the figure. */
  const lastSettled = lastSettledNet(biz);
  /* v624 - A CONSTRUCTION COMPANY LOSES WHAT ITS MONTH SETTLED, LIKE EVERY OTHER BUSINESS. v586 divided the account by the
     company's own burn, which is the trading bills plus the next instalment of its own build. The build instalment is money
     going into the company's own asset, not a loss, and the company's own line already says the build waits rather than the
     company closing when it cannot pay. So the loss line and the countdown come from the last settled month, and the build
     instalment is named on its own line, in its own words, in buildLine below. */
  if (company) {
    const rw = companyRunway(S, biz);
    const equityC = runningCapital(biz);
    const losingC = lastSettled < 0;
    const buildLine = Number(rw.build) > 0
      ? `Its own build asks the account for ${businessOwnMoney(S, biz, rw.build)} next month. That is money going into the build, not a loss.`
      : '';
    return {
      months: losingC ? Math.max(0, Math.floor(equityC / Math.abs(lastSettled))) : null,
      equity: equityC, lossPerMonth: losingC ? Math.abs(lastSettled) : 0, losing: losingC, lastNet: lastSettled,
      tech: false, company: true, fund: 'account', window: (biz.construction?.treasury?.history || []).length,
      bills: rw.bills, build: rw.build, line: rw.line, short: rw.short, buildLine
    };
  }
  /* v624 - the money it has left is the running capital, from the one function, and it is not clamped: a business that has
     burned through what was put in reads negative here so the card, the countdown and the closure rule all see the same
     fact. */
  /* v222 - A STARTUP'S MONEY IS ITS RESERVE, THE SAME FIGURE THE FUNDING LADDER READS. For a tech business the running
     capital is the capital line - what the founder sank at launch - but a startup's month is paid from its reserve first
     (v576) and the part the reserve cannot cover stands unpaid, so a startup with an empty reserve read "63 months" of
     runway from money it cannot spend while the banner beside the tile said the month had no fund behind it. The tile now
     reads the reserve, so the countdown and the warning measure the same money. */
  const equity = tech ? Math.max(0, Math.round(Number(biz.tech && biz.tech.reserve) || 0)) : runningCapital(biz);
  const hist = (Array.isArray(biz.history) ? biz.history : []).slice(-6);
  const nets = hist.map(h => Number(h && h.net) || 0);
  /* v624 - the run rate is the last settled month, not an average that hides the good ones (see the note above). */
  const last = lastSettled;
  const losing = last < 0;
  const months = losing ? Math.max(0, Math.floor(equity / Math.abs(last))) : null;
  /* v576 - THE LINE SAYS WHOSE MONEY IT IS AND OVER WHICH MONTHS. "78 months left" on a business with negative equity is a
     number he cannot check; the fund and the window are part of the figure, not a footnote. */
  const fund = tech ? 'reserve' : company ? 'account' : 'capital';
  return { months, equity, lossPerMonth: losing ? Math.abs(last) : 0, losing, lastNet: last, tech, company, fund, window: nets.length };
}

/* v532 — the countdown in words, from the one function above, so the card and the stake panel cannot disagree. A runway past
   ten years is not a countdown the player can act on, so it says so instead of printing six figures of months. */
export function businessRunwayText(S, biz) {
  const rw = businessRunway(S, biz);
  /* v624 - a company reads the same sentence as every other business, and the build instalment is its own line under it
     (rw.buildLine), so a build instalment is never printed as a loss. */
  if (!rw.losing) return { months: null, short: '', long: '', build: rw.buildLine || '' };
  const basis = rw.tech ? 'reserve' : 'capital';
  /* v553 — a construction company's money is its account, and the sentence says so instead of calling the account "capital". */
  const funds = rw.company ? 'money in the account' : basis;
  const against = rw.company ? 'in the account' : `of ${basis}`;
  if (rw.months === null) return { months: null, short: 'Losing money', long: '', build: rw.buildLine || '' };
  /* v624 - A BUSINESS WITH NOTHING LEFT HAS NOTHING TO COUNT DOWN. The line used to read "About 0 months of capital left, at
     the average loss of ... against 0 of capital": there is no runway to describe, the capital is already gone, and the
     sentence says that instead. */
  if (rw.equity <= 0) {
    /* v624 - WHAT THE CODE ACTUALLY DOES, IN EACH CASE. A shop that settles a losing month with nothing left is closed and
       sold (checkDistressAndDeath). A startup and a construction company are not: v576 made the reserve fund the startup and
       left the next month to the owner, and the funding card is how he covers it. The copy says which one this business is,
       because promising a closure that will not happen is worse than a wrong number. */
    const covered = rw.tech || rw.company;
    return {
      months: 0, equity: rw.equity, lossPerMonth: rw.lossPerMonth, tech: rw.tech, company: rw.company,
      short: rw.tech ? 'Reserve gone' : rw.company ? 'Account empty' : 'Capital gone',
      build: rw.buildLine || '',
      long: covered
        ? `Its ${funds} is gone: the losses have used up everything that was put in and left it ${businessOwnMoney(S, biz, Math.abs(rw.equity))} short, losing about ${businessOwnMoney(S, biz, rw.lossPerMonth)} a month. Nothing is left to carry the next month, so covering it is your call: the funding card is where you put money in, or you close it.`
        : `Its ${funds} is gone: the losses have used up everything that was put in and left it ${businessOwnMoney(S, biz, Math.abs(rw.equity))} short, losing about ${businessOwnMoney(S, biz, rw.lossPerMonth)} a month. Nothing is left to see it through, so it closes on its next losing month.`
    };
  }
  /* v576 - what fund, over which months */
  /* v624 - the run rate is the last settled month (see businessRunway), so the sentence names that month instead of an
     average over a window. */
  const window = 'the last settled month';
  const short = rw.months > 120 ? 'No end in sight' : `${rw.months} mo · ${rw.fund}`;
  const long = rw.months > 120
    ? `It loses about ${businessOwnMoney(S, biz, rw.lossPerMonth)} a month against ${businessOwnMoney(S, biz, rw.equity)} ${against}: that is more than ten years at this rate, so the money is not what will stop it.`
    : `About ${rw.months} month${rw.months === 1 ? '' : 's'} of ${funds} left, at the loss of ${window}. It lost ${businessOwnMoney(S, biz, rw.lossPerMonth)} last month against ${businessOwnMoney(S, biz, rw.equity)} ${against}: if nothing changes it closes on its own when that runs out, sold for half of what is left.`;
  return { months: rw.months, short, long, equity: rw.equity, lossPerMonth: rw.lossPerMonth, tech: rw.tech, company: !!rw.company, build: rw.buildLine || '' };
}

/* The death itself, in place — the record stays in the portfolio,
   marked dead, so W5 (fate) and the card can read it. Staff go
   through the existing severance path; salvage (half the capital
   left) pays the business debt first, the rest lands in personal
   cash; the journal says what happened in plain words. */
export function killBusiness(S, biz, cause) {
  ensureExtendedState(S);
  if(!biz||biz.dead||!(S.career.businesses||[]).includes(biz))return{ok:false,msg:'No active owned business.'};
  equipmentLeaseClose(biz,S.year*12+S.month);
  const name = biz.name || 'The business';
  biz.dead = true;
  biz.deathCause = cause;
  biz.deadYear = S.year;
  biz.deadMonth = S.month;
  biz.misses = 0; /* the death supersedes the miss chain — it is dead, not late */
  const staffCount = (biz.staff || []).length;
  let severancePaid = 0;
  let severanceUnpaid = 0;
  if (staffCount > 0) {
    try {
      const fired = fireAllStaff(S, biz, `closed, ${cause}`);
      severancePaid = Math.max(0, (fired?.totalSeverance || 0) - (fired?.unpaid || 0));
      severanceUnpaid = fired?.unpaid || 0;
    } catch (_) {
      biz.staff = [];
      biz.employees = 0;
    }
  }
  const salvage = businessSalvage(biz);
  const exit = settleBusinessExitDebt(S, biz, salvage,businessSalvage({...biz,equityOwned:100}));
  const debtPaid = exit.debtPaid;
  const remainder = exit.proceeds;
  if (remainder > 0) walletMove(S, remainder, `Money from selling parts sale, after bills: ${name} (${cause})`, 'business');
  biz.capitalInvested = 0;
  const debtLeft = exit.shortfall;
  recordJournal(S, `${name} has closed, ${cause}. It was sold off for ${formatMoney(salvage, S.country)} in money from selling parts${debtPaid > 0 ? `, of which ${formatMoney(debtPaid, S.country)} went to pay its debts` : ''}${debtLeft > 0 ? `; ${formatMoney(debtLeft, S.country)} of business debt is still owed` : ''}.${staffCount > 0 ? ` ${staffCount} employee${staffCount > 1 ? 's' : ''} lost their jobs (leaving pay ${formatMoney(severancePaid, S.country)} paid${severanceUnpaid > 0 ? `, ${formatMoney(severanceUnpaid, S.country)} still owed` : ''}).` : ''}`, 'money');
  /* v532 — the player learns it in the month it happens, in the game, not from a debt row later: the cause, what the
     salvage sale brought, what went to bills, what came back, what is still owed and any severance unpaid. */
  const [instalmentChoice, fullChoice] = closedBusinessPayChoices(S, name, S.year, S.month);
  queueScene(S, {
    key: `biz_dead_${biz.id}_${S.year}_${S.month}`,
    category: 'money',
    title: `${name} Has Closed`,
    text: `${name} has closed, ${cause}. It was sold off for ${formatMoney(salvage, S.country)} in money from selling parts${debtPaid > 0 ? `; ${formatMoney(debtPaid, S.country)} of that paid its unpaid bills` : ''}${remainder > 0 ? `; ${formatMoney(remainder, S.country)} came back to you` : ''}${debtLeft > 0 ? `; ${formatMoney(debtLeft, S.country)} is still owed and is now in collections` : ''}.${staffCount > 0 ? ` ${staffCount} employee${staffCount > 1 ? 's' : ''} lost their jobs, leaving pay ${formatMoney(severancePaid, S.country)} paid${severanceUnpaid > 0 ? `, ${formatMoney(severanceUnpaid, S.country)} still owed` : ''}.` : ''}`,
    choices: [
      { label: 'Understood', dismiss: true },
      { label: instalmentChoice.label, available: instalmentChoice.available, lockReason: instalmentChoice.lockReason, effect: instalmentChoice.effect },
      { label: fullChoice.label, available: fullChoice.available, lockReason: fullChoice.lockReason, effect: fullChoice.effect },
    ]
  });
  return { ok: true, salvage, debtPaid, debtLeft, staffCount, severancePaid, severanceUnpaid };
}

/* ------------------------------------------------------------------ *
   Market shocks — ONE hash roll per settled month, from the second
   settled month on (a new business's first month is its opening).
   The roll is hashSeed(business id + month index) / 2^32: deterministic
   per business-month, and it consumes NOTHING from the shared rng
   stream, so a shock never shifts the wave sequence other systems
   measure. Returns { shock: 'none' | 'severe' | 'slump' |
   'slump-ongoing' } and writes the effect onto the P&L (revenue down,
   breakdown cost up).
   ------------------------------------------------------------------ */
/* A SHOCK IS A RECORD, NOT A REFRAIN. A bad month and a slump are things that happen to a
   business, and one that owns a shop for thirty years will meet several of them. Each one is
   written with the year it belongs to, and the journal's own cap (recordJournalCapped) folds
   the rest: the second notice says what has changed rather than printing the first again, and
   a third does not print at all. Keyed per business and per kind, so a cafe's bad month and
   its slump are counted apart, and two shops are counted apart. */
function recordShockLine(S, biz, kind, variants) {
  recordJournalCapped(S, `bizShock:${biz.id}:${kind}`, variants, 'money', 2);
}

export function applyMarketShock(S, biz, pl) {
  const priorSettledMonths = Math.max(0, (Array.isArray(biz.history) ? biz.history.length : 0) - 1);
  if (priorSettledMonths < 1) return { shock: 'none' };
  if ((Number(biz.marketSlumpMonths) || 0) > 0) {
    biz.marketSlumpMonths -= 1;
    pl.revenue = Math.max(0, Math.round(pl.revenue * SHOCK_SLUMP_REV_MULT));
    pl.marketSlump = true;
    return { shock: 'slump-ongoing', monthsLeft: Number(biz.marketSlumpMonths) };
  }
  const r = hashSeed(`${biz.id}:${businessMonthIndex(S)}`) / 4294967296;
  if (r < SHOCK_SEVERE_CHANCE) {
    const breakdown = Math.round((Number(biz.monthlyCost) || 0) * SHOCK_BREAKDOWN_SHARE);
    pl.revenue = Math.max(0, Math.round(pl.revenue * SHOCK_SEVERE_REV_MULT));
    if (breakdown > 0) {
      pl.other = Math.max(0, (Number(pl.other) || 0) + breakdown);
      pl.costs = (Number(pl.costs) || 0) + breakdown;
      pl.breakdownCost = breakdown;
    }
    pl.marketShock = 'severe';
    recordShockLine(S, biz, 'severe', [
      `A bad month at ${biz.name} in ${S.year}: takings collapsed and something broke (${formatMoney(breakdown, S.country)} to fix). Bad months happen, but two or three in a row will eat the capital.`,
      `Another bad month at ${biz.name} in ${S.year}: takings collapsed again and this repair bill is ${formatMoney(breakdown, S.country)}. Two of these and the capital starts to go.`
    ]);
    return { shock: 'severe', breakdown };
  }
  if (r < SHOCK_SLUMP_CHANCE) {
    biz.marketSlumpMonths = SHOCK_SLUMP_MONTHS - 1; /* this month counts as the first of three */
    pl.revenue = Math.max(0, Math.round(pl.revenue * SHOCK_SLUMP_REV_MULT));
    pl.marketSlump = true;
    recordShockLine(S, biz, 'slump', [
      `Trade has turned down for ${biz.name} in ${S.year}, fewer customers coming in, and it looks like it will last a few months. A short slump is survivable; a long one eats the capital.`,
      `Trade has turned down again for ${biz.name} in ${S.year}, the second slump since it opened. Fewer customers, and this one is expected to run a few months too.`
    ]);
    return { shock: 'slump', monthsLeft: Number(biz.marketSlumpMonths) };
  }
  return { shock: 'none' };
}

/* ------------------------------------------------------------------ *
   monthEffects — the W3/W4 contract. A plain object stamped on the
   business by role/operation actions during the month; the fold reads
   it, applies it and clears it. All fields optional.
   ------------------------------------------------------------------ */
export function readMonthEffects(biz) {
  const me = (biz && typeof biz.monthEffects === 'object' && biz.monthEffects) || {};
  return {
    revenueMult: Number(me.revenueMult) || 1,
    revenueAdd: Number(me.revenueAdd) || 0,
    footfallShare: Number(me.footfallShare) || 0,
    costAdd: Number(me.costAdd) || 0,
    /* v554 — the role part of these two, and the base it was priced on, so the settlement can re-price a role's share
       on the takings the month really made. */
    _roleRevAdd: Number(me._roleRevAdd) || 0,
    _roleCostAdd: Number(me._roleCostAdd) || 0,
    _roleBase: Number(me._roleBase) || 0,
    repeatRateDelta: Number(me.repeatRateDelta) || 0,
    moraleDelta: Number(me.moraleDelta) || 0,
    notes: Array.isArray(me.notes) ? me.notes.filter(n => typeof n === 'string' && n) : []
  };
}

/* ------------------------------------------------------------------ *
   Render — delivered here, NOT wired into views.js (the coordinator
   wires them; insertion points are in the W2 report).
   ------------------------------------------------------------------ */
export function escText(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderBrandHtml(S, biz) {
  if (!biz) return '';
  const brand = Number(biz.brandValue ?? BRAND_START_VALUE);
  const mult = brandRevenueMult(S, biz);
  const pct = Math.round((mult - 1) * 100);
  const lastDelta = biz.lastPL && typeof biz.lastPL.brandDelta === 'number' ? biz.lastPL.brandDelta : null;
  const deltaText = lastDelta === null ? ''
    : lastDelta > 0 ? ` (up ${formatMoney(lastDelta, S.country)} last month)`
    : lastDelta < 0 ? ` (down ${formatMoney(Math.abs(lastDelta), S.country)} last month)` : ' (unchanged last month)';
  const check = breakoutCheck(S, biz);
  const rows = [
    /* v223 T6 - "needs 6" said nothing about what 6 counts; it is the business level. */
    [`Size ${biz.level} (needs size ${BREAKOUT_MIN_LEVEL})`, biz.level >= BREAKOUT_MIN_LEVEL],
    [`${check.profitableMonths} profitable ${check.profitableMonths === 1 ? 'month' : 'months'} in a row (needs ${BREAKOUT_MIN_PROFITABLE_MONTHS})`, check.profitableMonths >= BREAKOUT_MIN_PROFITABLE_MONTHS],
    [`${Math.round((Number(biz.repeatRate ?? 0.5)) * 100)}% repeat customers (needs ${Math.round(BREAKOUT_MIN_REPEAT_RATE * 100)}%)`, (Number(biz.repeatRate ?? 0.5)) >= BREAKOUT_MIN_REPEAT_RATE],
    [`Team skill ${Math.round(check.staffSkill)} (needs ${BREAKOUT_MIN_STAFF_SKILL})`, check.staffSkill >= BREAKOUT_MIN_STAFF_SKILL],
    [`Brand value ${formatMoney(brand, S.country)} (needs ${formatMoney(BREAKOUT_MIN_BRAND_VALUE, S.country)})`, brand >= BREAKOUT_MIN_BRAND_VALUE]
  ].map(([label, met]) => `<div>${met ? '✓' : '·'} ${escText(label)}</div>`).join('');
  const groupNote = biz.group
    ? `<div class="muted">Part of the ${escText(biz.name)} group. The brand that moves money taken in is the whole group's (about ${aboutMoney(groupBrandValue(S, biz), S.country)}).</div>`
    : '';
  return `
  <div class="biz-brand-section" style="margin-top:10px;">
    <h4>Brand, ${escText(biz.name)}</h4>
    <div>Brand value: about <strong>${escText(aboutMoney(brand, S.country))}</strong>${escText(deltaText)}, worth <strong>${pct > 0 ? `+${pct}% money taken in` : 'nothing extra yet'}</strong>${pct > 0 ? ` (brand above ${formatMoney(BRAND_START_VALUE, S.country)} pays +1% per ${formatMoney(1000, S.country)}, up to +50%)` : ` (brand above ${formatMoney(BRAND_START_VALUE, S.country)} pays +1% money taken in per ${formatMoney(1000, S.country)})`}.</div>
    <div class="muted" style="font-size:12px;">A profitable month grows the brand (+${formatMoney(BRAND_PROFIT_BASE, S.country)} + 2% of the profit); a losing month shrinks it.</div>
    ${groupNote}
    <div style="margin-top:6px;"><strong>Breaking out, what it takes:</strong></div>
    ${rows}
    ${biz.group ? '' : `<div class="muted" style="font-size:12px;">Meet all five and ${escText(biz.name)} becomes a group: a head office, a regional manager and a supply chain.</div>`}
  </div>`;
}

export function renderGroupHtml(S, biz) {
  if (!biz || !biz.group) return '';
  const g = biz.group;
  const members = groupMembers(S, biz);
  const branches = members.slice(1);
  const rm = g.regionalManager || {};
  const rmPct = Math.round((regionalManagerRevenueMult(S, biz) - 1) * 100);
  const discount = supplyChainDiscount(S, biz);
  const rows = branches.map(b => {
    const pl = b.lastPL;
    const plText = pl
      ? `last month net ${formatMoney(pl.net, S.country)}`
      : 'no month settled yet';
    return `<div>· <strong>${escText(b.name)}</strong>, ${escText(b.branchType || 'shop')} in ${escText(b.city)} · ${(b.staff || []).length} staff · ${plText}</div>`;
  }).join('');
  return `
  <div class="biz-group-section" style="margin-top:10px;">
    <h4>Group, ${escText(biz.name)} (formed ${escText(String(g.formedMonth || ''))}/${escText(String(g.formedYear || ''))})</h4>
    <div>Head office in ${escText(g.headOffice?.city || biz.city || '')}: <strong>${escText(formatMoney(g.headOffice?.monthlyCostLocal || headOfficeCost(S, biz), S.country))}/month</strong> · ${g.headOffice?.staff ?? HEAD_OFFICE_STAFF} staff (an office manager and an admin).</div>
    <div>Regional manager: <strong>${escText(rm.name || '—')}</strong> (skill ${rm.skill ?? '?'}), ${escText(formatMoney(rm.wage || 0, S.country))}/month. Every branch earns <strong>+${rmPct}% money taken in</strong> under them.</div>
    <div>Supply chain: buying in bulk cuts what every branch pays for stock by <strong>${Math.round(discount * 100)}%</strong> (${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}${branches.some(b => b.branchType === 'warehouse') ? `, including ${branches.filter(b => b.branchType === 'warehouse').length} warehouse${branches.filter(b => b.branchType === 'warehouse').length === 1 ? '' : 's'}` : ''}).</div>
    <div>Group brand value: about <strong>${escText(aboutMoney(groupBrandValue(S, biz), S.country))}</strong>, worth <strong>+${Math.round((brandRevenueMult(S, biz) - 1) * 100)}% money taken in</strong> across the group.</div>
    <div style="margin-top:4px;">${rows || '<div class="muted">No branches yet, open one and it joins the group.</div>'}</div>
  </div>`;
}

/* v2.20 I4 — the group section no longer renders as its own open card
   (the card is a menu now). Its lines live where they belong:
   - the head-office and regional-manager costs are real P&L lines the
     parent pays, so they sit in the menu's Cash section;
   - the bulk-discount line sits in the menu's Suppliers section.
   The member rows duplicate the Branches list and the group brand
   value duplicates the Brand section, so neither is repeated here. */
export function renderGroupCashLinesHtml(S, biz) {
  if (!biz || !biz.group) return '';
  const g = biz.group;
  const rm = g.regionalManager || {};
  const hoCost = headOfficeCost(S, biz);
  const rmWage = regionalManagerWage(S, biz);
  return `
  <div style="margin-top:6px;"><strong>Group costs (paid by ${escText(biz.name)}).</strong>
    <div class="muted">Head office in ${escText(g.headOffice?.city || biz.city || '')}: ${escText(formatMoney(hoCost, S.country))}/month · ${g.headOffice?.staff ?? HEAD_OFFICE_STAFF} staff (an office manager and an admin).</div>
    <div class="muted">Regional manager: ${escText(rm.name || '—')} (skill ${rm.skill ?? '?'}), ${escText(formatMoney(rmWage, S.country))}/month. Every branch earns +${Math.round((regionalManagerRevenueMult(S, biz) - 1) * 100)}% money taken in under them.</div>
  </div>`;
}

export function renderGroupSupplyLineHtml(S, biz) {
  if (!biz || !biz.group) return '';
  const members = groupMembers(S, biz);
  const branches = members.slice(1);
  const discount = supplyChainDiscount(S, biz);
  return `<div class="muted" style="margin-top:6px;">Group supply chain: buying in bulk cuts what every branch pays for stock by <strong>${Math.round(discount * 100)}%</strong> (${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}${branches.some(b => b.branchType === 'warehouse') ? `, including ${branches.filter(b => b.branchType === 'warehouse').length} warehouse${branches.filter(b => b.branchType === 'warehouse').length === 1 ? '' : 's'}` : ''}).</div>`;
}
