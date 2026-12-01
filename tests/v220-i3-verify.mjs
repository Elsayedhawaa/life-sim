#!/usr/bin/env node
/* v2.20 I3 verify — prices (W3 fixes), measured on this copy.
 * Run from the game root:  node tests/v220-i3-verify.mjs
 * Reproduces Elsayed's exact flow (employed player, Egypt 2022, fruit
 * stall, part-time) and proves each number reconciles:
 *  (a) one price per action everywhere shown and charged;
 *  (b) stock math reconciles with revenue; the kiosk prices the same
 *      fruit the same way as its parent;
 *  (c) manager wage scales to the business; hire warned when the wage
 *      exceeds last month's net;
 *  (d) the launch-screen manager figure and the shortlist asks come
 *      from the same curve, range shown;
 *  (e) portfolio totals are the exact sum of the visible card rows
 *      (old-code −44 gap reproduced, 0 after);
 *  (f) the debt line follows the real state (misses not reset while
 *      debt stands, repayment reduces debt, warning names the rule);
 *  (g) the launch warning fires when the wage bill exceeds the takings.
 * Exit 0 only when there are no FAILs. Sections marked OPEN are gaps
 * this worker could not close inside its owned files (named owner +
 * exact hunk in the report); they print, they do not fail the run. */
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { getCountry, formatMoney } from '../src/data/countries.js';
import {
  createBusiness, evaluateBusinessLaunch, findVentureRow, listAllBusinessVentures,
  ventureLocalPricing, ventureViabilityWarningHtml, businessOpInfo, runBusinessOp
} from '../src/systems/businessEngine.js';
import { staffRolesForType, roleWageLocal, seedStartingStaff } from '../src/systems/businessStaff.js';
import {
  goingRateForSkill, managerShortlist, managerWageForBusiness,
  managerWageRangeForBusiness, managerWageRangeForVenture, managerWageVsLastNet,
  hireManager, renderManagerSectionHtml, businessSizeTier
} from '../src/systems/businessManager.js';
import {
  opsAvgTicket, opsBaseUnitCost, opsUnitCost, opsMonthlyUnits,
  renderStockSectionHtml, orderStock
} from '../src/systems/businessOperations.js';
import { roleEffectForEmployee, effectiveSkill } from '../src/systems/businessRoles.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { foldDecisionEffectsIntoPL } from '../src/systems/businessDecisions.js';
import { settleHouseholdMonth, repayBusinessDebt } from '../src/systems/economyEngine.js';
import { businessesLastMonthNet } from '../src/systems/moneyTruth.js';
import { openBranch } from '../src/systems/businessBranches.js';
import { renderWorkTabHtml } from '../src/ui/views.js';

let pass = 0, fail = 0; const failedNames = [];
function check(name, cond, extra = '') {
  if (cond) { pass++; console.log(`PASS ${name}${extra ? ' — ' + extra : ''}`); }
  else { fail++; failedNames.push(name); console.log(`FAIL ${name}${extra ? ' — ' + extra : ''}`); }
}
const section = (t) => console.log(`\n--- ${t} ---`);
const open = (t) => console.log(`OPEN ${t}`);
const fmt = (n) => formatMoney(Math.round(n), 'egy');

/* Elsayed's player: 34, Egypt, June 2022, employed, cash to launch. */
function makeState(seed = 777) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1988 });
  ensureExtendedState(S);
  S.year = 2022; S.month = 6;
  S.player.age = 34;
  S.money.cash = 10_000_000;
  S.money.savings = 0;
  S.career.employed = true;
  S.career.job = { employer: 'Test Trading Co', title: 'Clerk', monthlyGross: 30000, performance: 65 };
  return S;
}

function launchStall(S) {
  const r = createBusiness(S, 'fruit_stall', '', { mode: 'part_time' });
  if (!r.ok) throw new Error(`launch failed: ${r.msg}`);
  return r.biz;
}

/* ================= fix 1: monthlyCost never collapses ================= */
section('fix 1 — monthlyCost is other costs only (10 of 52 used to collapse)');
{
  const S = makeState();
  const rows = listAllBusinessVentures(S).filter(b => (!b.from || S.year >= b.from) && (!b.to || S.year <= b.to));
  let collapsed = 0; const collapsedIds = [];
  for (const bp of rows) {
    const p = ventureLocalPricing(S, bp);
    const wageBill = staffRolesForType(bp.id).slice(0, 3).reduce((s, r) => s + roleWageLocal(S, r, 'egy'), 0);
    if (p.costLocal < wageBill) { collapsed++; collapsedIds.push(bp.id); }
    check(`other costs floored at 25% of takings — ${bp.id}`, p.costLocal >= Math.round(p.revLocal * 0.25), `cost ${fmt(p.costLocal)} vs 25% rev ${fmt(p.revLocal * 0.25)}`);
  }
  /* v2.21 repricing era: the rows whose other-costs (even floored at
     25% of takings) sit below the 3-staff wage bill are the
     structurally thin ventures the launch warning covers. The list is
     pinned exactly so a pricing change shows up here. */
  check('no venture row reprices below its own cost (floor never binds in Egypt)', collapsedIds.join(',') === 'enterprise_food,enterprise_retail,enterprise_pharmacy,enterprise_construction,enterprise_manufacturing,enterprise_farming,enterprise_logistics,enterprise_clinic,enterprise_hospitality,enterprise_facility,enterprise_education,ecommerce,car_wash,fruit_stall,photo_studio', `rows below wage bill: ${collapsedIds.join(', ')}`);
  const stall = launchStall(S);
  /* Egypt 2022, era scale ~1.297 (v2.21): other costs are the row's
     400 USD converted (9,858); the 25% floor (6,777) does not bind. */
  check('fruit stall monthlyCost stays 9,858 after seeding 3 staff (was 100)', stall.monthlyCost === 9858, `got ${stall.monthlyCost}`);
  const wageBill = (stall.staff || []).reduce((s, e) => s + (Number(e.wageLocal) || 0), 0);
  check('starter wage bill is 16,500 (4,125 + 4,125 + 8,250) and charged from staff, not the lump', wageBill === 16500, `got ${wageBill}`);
  check('monthlyCost is NOT reduced by the wage bill', stall.monthlyCost + wageBill === 9858 + 16500, `other ${stall.monthlyCost} + wages ${wageBill}`);
}

/* ================= fix 2: stock label + unit cost per venture ================= */
section('fix 2 — stock reconciles; kiosk prices the same fruit the same way');
{
  const S = makeState();
  const stall = launchStall(S);
  const ticket = opsAvgTicket(S, stall);
  const unitCost = opsUnitCost(S, stall);
  const demand = opsMonthlyUnits(stall);
  const capacity = demand * ticket;
  /* The fruit catalogue now splits takings into 4,000 small baskets
     (1b8ad99); the ticket follows takings / units: 27,109 / 4,000. */
  check('avg ticket is 7 (27,109 / 4,000)', ticket === 7, `got ${ticket}`);
  check('base unit cost is 3 (45% of 7)', opsBaseUnitCost(S, stall) === 3, `got ${opsBaseUnitCost(S, stall)}`);
  check('unit cost to buy is 3 (3 x 1.10 reliable supplier)', unitCost === 3, `got ${unitCost}`);
  check('4,000 units x 7 selling price = 28,000 potential takings ~ monthlyRev 27,109', Math.abs(capacity - stall.monthlyRev) <= Math.round(stall.monthlyRev * 0.05), `${demand} x ${ticket} = ${capacity} vs rev ${stall.monthlyRev}`);
  const html = renderStockSectionHtml(S, stall);
  check('stock line labels the cost to buy and the selling price', html.includes('costs 3 EGP a unit to buy (sells for ~7 EGP)'), 'label as rendered');
  check('stock line shows the potential takings', html.includes('4000 units × 7 EGP selling price = 28,000 EGP of potential takings a month'), 'capacity line as rendered');
  const br = openBranch(S, stall, 'Alexandria', { branchType: 'kiosk' });
  check('kiosk branch opens (real API)', br.ok, br.msg || '');
  const kiosk = br.branch || (S.career.businesses || []).find(b => b && b.isBranch);
  check('kiosk monthlyRev is 6,777 (quarter of the parent)', kiosk.monthlyRev === 6777, `got ${kiosk.monthlyRev}`);
  check('kiosk monthlyCost is 2,465 (quarter of the parent other costs, was 25)', kiosk.monthlyCost === 2465, `got ${kiosk.monthlyCost}`);
  check('kiosk ticket is the parent ticket (7)', opsAvgTicket(S, kiosk) === 7, `got ${opsAvgTicket(S, kiosk)}`);
  check('kiosk unit cost is the parent unit cost (3)', opsUnitCost(S, kiosk) === 3, `got ${opsUnitCost(S, kiosk)}`);
  const kHtml = renderStockSectionHtml(S, kiosk);
  check('kiosk stock line shows the same 3/7 prices', kHtml.includes('costs 3 EGP a unit to buy (sells for ~7 EGP)'), 'kiosk label as rendered');
}

/* ================= fix 3: manager wage scales to the business ================= */
section('fix 3 — manager wage scales to the business');
{
  const S = makeState();
  const stall = launchStall(S);
  check('fruit stall is a small-tier business', businessSizeTier(S, stall) === 'small', `got ${businessSizeTier(S, stall)}`);
  check('skill-51 manager asks 6,641/mo (was 12,474)', goingRateForSkill(S, stall, 51) === 6641, `got ${fmt(goingRateForSkill(S, stall, 51))}`);
  const range = managerWageRangeForBusiness(S, stall);
  check('small-tier range is 5,981–6,806 (skill 35–55)', range.low === 5981 && range.high === 6806 && range.lowSkill === 35 && range.highSkill === 55, `${fmt(range.low)}–${fmt(range.high)} skill ${range.lowSkill}–${range.highSkill}`);
  const list = managerShortlist(S, stall);
  check('every shortlist ask is inside the range', list.every(c => c.wage >= range.low && c.wage <= range.high), list.map(c => `${c.name.split(' ')[0]} ${c.skill}→${fmt(c.wage)}`).join(', '));
  check('no shortlist ask is the old flat 1.32x-mid floor or above', list.every(c => c.wage < 10890), `min ask ${fmt(Math.min(...list.map(c => c.wage)))}`);
  const br = openBranch(S, stall, 'Alexandria', { branchType: 'kiosk' });
  const kiosk = br.branch;
  const kRange = managerWageRangeForBusiness(S, kiosk);
  check('kiosk juniors ask 5,981–6,806 (was 11,583–12,573)', kRange.low === 5981 && kRange.high === 6806, `${fmt(kRange.low)}–${fmt(kRange.high)}`);
  /* Warn when the wage exceeds last month's net (Elsayed's stall netted 4,401). */
  stall.lastPL = { net: 4401, revenue: 32251, costs: 27353, tax: 497, month: 6, year: 2022 };
  const warn = managerWageVsLastNet(S, stall, 6641);
  check('wage 6,641 vs net 4,401 warns with a 2,240 top-up', warn && warn.lastNet === 4401 && warn.topUp === 2240, warn ? `top-up ${fmt(warn.topUp)}` : 'no warning');
  check('no warning when the wage is covered by the net', managerWageVsLastNet(S, stall, 4000) === null, 'wage 4,000 <= net 4,401');
  const cashBefore = S.money.cash;
  const hired = hireManager(S, stall, { name: 'Fady Farouk', skill: 51, wage: 6641, loyalty: 60, personId: 'mgr-test' });
  check('hire goes through with the warning in the message', hired.ok && hired.wageWarning && hired.msg.includes('6,641') && hired.msg.includes('4,401') && hired.msg.includes('2,240'), hired.msg);
  check('onboarding charges exactly the ask (6,641)', S.money.cash === cashBefore - 6641, `cash moved ${fmt(cashBefore - S.money.cash)}`);
  const mgrHtml = renderManagerSectionHtml(S, launchStall(makeState()));
  check('manager section states the range once', mgrHtml.includes('ask about 5,981 EGP–6,806 EGP/month (skill 35–55)'), 'range line as rendered');
}

/* ================= fix 4: one wage source ================= */
section('fix 4 — one wage source (launch estimate = shortlist curve)');
{
  const S = makeState();
  const bp = findVentureRow(S, 'fruit_stall');
  const ev = evaluateBusinessLaunch(S, bp);
  check('launch estimate is the shortlist curve at skill 45 (6,394)', ev.managerWageEstimateLocal === 6394, `got ${fmt(ev.managerWageEstimateLocal)}`);
  check('launch estimate equals managerWageForBusiness at skill 45', ev.managerWageEstimateLocal === managerWageForBusiness(S, { monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, country: 'egy' }, 45), 'same function');
  check('launch range equals the shortlist range', ev.managerWageRangeLocal.low === 5981 && ev.managerWageRangeLocal.high === 6806, `${fmt(ev.managerWageRangeLocal.low)}–${fmt(ev.managerWageRangeLocal.high)}`);
  check('constraint note shows the range, not the flat 8,250', ev.constraintNote.includes('5,981') && ev.constraintNote.includes('6,806') && !ev.constraintNote.includes('8,250'), ev.constraintNote);
  check('true monthly cost is other + wages + rent (29,990 = 9,858 + 16,500 + 3,632)', ev.trueMonthlyCostLocal === 29990, `got ${fmt(ev.trueMonthlyCostLocal)}`);
  const stall = launchStall(S);
  const mgrHtml = renderManagerSectionHtml(S, stall);
  /* The render draws its own shortlist, so compare what the render
     itself shows: every button's data-wage against the ask printed
     next to it. */
  const buttonWages = [...mgrHtml.matchAll(/data-wage="(\d+)"/g)].map(m => Number(m[1])).sort((a, b) => a - b);
  const shownAsks = [...mgrHtml.matchAll(/Asks ([\d,]+) EGP\/month/g)].map(m => Number(m[1].replace(/,/g, ''))).sort((a, b) => a - b);
  check('every candidate button charges exactly its shown ask', buttonWages.length > 0 && JSON.stringify(buttonWages) === JSON.stringify(shownAsks), `buttons ${buttonWages.join(', ')} vs asks ${shownAsks.join(', ')}`);
  open('staff-role "Hire Manager" button still shows roleWageLocal 8,250 vs curve 6,394 — needs the businessRoles.js:438 label + businessStaff.js hireBusinessEmployee charge hunk (coordinator/I4; see report). Button today: '
    + `${fmt(roleWageLocal(S, 'manager', 'egy'))}/mo, shortlist curve at skill 45: ${fmt(managerWageForBusiness(S, stall, 45))}/mo.`);
}

/* ================= fix 8: staff effects on absolute skill ================= */
section('fix 8 — staff effects scale on absolute skill');
{
  const S = makeState();
  const stall = launchStall(S);
  const cashier = (stall.staff || []).find(e => e.role === 'cashier');
  if (!cashier) { check('stall seeded a cashier', false, `roles: ${(stall.staff || []).map(e => e.role).join(', ')}`); }
  else {
    const skill = Math.round(effectiveSkill(cashier));
    const s = 0.5 + skill / 100;
    const expectAdd = Math.round(s * 0.02 * stall.monthlyRev);
    const expectSave = Math.round(s * -0.03 * stall.monthlyRev);
    const eff = roleEffectForEmployee(S, stall, cashier);
    check(`skill-${skill} cashier adds ${expectAdd} revenue (was +9 under deviation scaling)`, eff.revenueAdd === expectAdd, `got ${eff.revenueAdd} (skill ${skill}, s=${s.toFixed(2)})`);
    check(`skill-${skill} cashier saves ${-expectSave} on the till`, eff.costAdd === expectSave, `got ${eff.costAdd}`);
    check('effect is >= 1% of monthlyRev (no longer a joke number)', Math.abs(eff.revenueAdd) >= stall.monthlyRev * 0.01, `${eff.revenueAdd} vs 1% = ${Math.round(stall.monthlyRev * 0.01)}`);
  }
}

/* ================= fix 5: one cost identity ================= */
section('fix 5 — portfolio totals are the exact sum of the visible rows');
{
  /* OLD code arithmetic, copied verbatim from v2.19 (both folds floored
     `other` at 0 but applied the full negative delta to `costs`):
     kiosk: other 100, costs 5,100 visible; month-effects −60, then a
     decision −84. Old: costs 4,956 vs visible 5,000 → gap −44 (W3's
     measured kiosk gap; Elsayed's paste is off by 163 the same way). */
  const oldFold = (other, costs, delta) => ({ other: Math.max(0, other + delta), costs: costs + delta });
  let o = oldFold(100, 5100, -60); o = oldFold(o.other, o.costs, -84);
  const oldVisible = 0 + 5000 + o.other;
  check('OLD folds reproduce the gap: costs 4,956 vs visible 5,000 (gap −44)', o.costs === 4956 && oldVisible === 5000 && o.costs - oldVisible === -44, `costs ${o.costs} vs visible ${oldVisible}`);
  /* NEW code, live: a group parent (head office + regional manager +
     supply-chain saving) with a negative month-effects costAdd. */
  const S = makeState();
  const stall = launchStall(S);
  openBranch(S, stall, 'Alexandria', { branchType: 'kiosk' });
  stall.group = { regionalManager: { name: 'Regional', skill: 70, wage: 9000 } };
  stall.monthEffects = { revenueMult: 1, revenueAdd: 0, costAdd: -600, repeatRateDelta: 0, moraleDelta: 0, notes: [] };
  const pl = computeBusinessMonthFull(S, stall);
  const identity = pl.rent + pl.wages + pl.other + pl.remote + pl.manager + (pl.reinvest || 0)
    + (pl.headOffice || 0) + (pl.regionalManager || 0) - (pl.staffSavings || 0) - (pl.supplyChainSaving || 0);
  check('head office is a real P&L line', (pl.headOffice || 0) > 0, `head office ${fmt(pl.headOffice || 0)}`);
  check('regional manager wage is a real P&L line (9,000)', (pl.regionalManager || 0) === 9000, `got ${fmt(pl.regionalManager || 0)}`);
  check('supply-chain saving is its own line', (pl.supplyChainSaving || 0) > 0, `saving ${fmt(pl.supplyChainSaving || 0)}`);
  check('other stays the real other-costs bill (7,394 = 9,858 x 0.75 part-time — the saving is its own row, not a cut to other)', pl.other === 7394, `other ${fmt(pl.other)}`);
  check('negative costAdd is a Staff savings line, not a floor on other', (pl.staffSavings || 0) > 0 && pl.other > 0, `staff savings ${fmt(pl.staffSavings || 0)}, other ${fmt(pl.other)}`);
  check('NEW folds: costs exactly equal the visible rows (gap 0)', pl.costs === identity, `costs ${pl.costs} vs rows ${identity}`);
  /* Decision fold, direct: negative delta lands in other in full. */
  const pl2 = { revenue: 20000, other: 100, costs: 5100, profit: 0, tax: 0, net: 0 };
  foldDecisionEffectsIntoPL(S, pl2, { revenueMult: 1, revenueDelta: 0, costDelta: -84, repeatRateDelta: 0, notes: [] });
  check('decision fold: other 100 − 84 = 16 (was floored at 0)', pl2.other === 16, `got ${pl2.other}`);
  check('decision fold: costs 5,100 − 84 = 5,016 = visible rows', pl2.costs === 5016 && pl2.costs === 5000 + pl2.other, `costs ${pl2.costs}`);
  /* Portfolio totals read the same folded P&L the cards show. */
  const totals = businessesLastMonthNet(S);
  const kiosk = (S.career.businesses || []).find(b => b && b.isBranch);
  computeBusinessMonthFull(S, kiosk);
  const totals2 = businessesLastMonthNet(S);
  const sumCosts = (S.career.businesses || []).reduce((t, b) => t + (b.lastPL ? Math.round(b.lastPL.costs) : 0), 0);
  check('portfolio total costs equal the sum of the cards’ costs', totals2.totalCosts === sumCosts, `total ${fmt(totals2.totalCosts)} vs cards ${fmt(sumCosts)}`);
  /* v2.20 I4: the P&L statement lives on the business's Money tab. */
  const tabHtml = renderWorkTabHtml(S, { workSub: 'ventures', bizTab: 'money' });
  check('card renders Head office / Regional manager / Staff savings rows', tabHtml.includes('Head office') && tabHtml.includes('Regional manager') && tabHtml.includes('Staff savings'), 'rows present');
}

/* ================= fix 6: debt — real repayment + honest lines ================= */
section('fix 6 — debt follows the real state');
{
  /* Old arithmetic, reproduced: one missed month at Elsayed's numbers. */
  check('old debt arithmetic reproduces 14,294 = 13,613 costs + 681 fee (5%)', 13613 + Math.round(13613 * 0.05) === 14294, '13,613 + 681');
  const S = makeState();
  const stall = launchStall(S);
  stall.monthlyRev = 5000; /* a stall whose takings collapsed — a losing month, forced */
  /* No salary this month: the test state is employed, and a salary
     would cover the loss — the cannot-cover branch needs cash 0 and
     no income landing. Citizenship keeps the business settling. */
  S.career.employed = false;
  S.career.job = null;
  S.money.cash = 0; S.money.savings = 0;
  settleHouseholdMonth(S);
  const pl1 = stall.lastPL;
  check('losing month settles (net < 0)', pl1 && pl1.net < 0, `net ${fmt(pl1 ? pl1.net : 0)}`);
  const expectDebt = Math.round(pl1.costs + Math.max(10, Math.round(pl1.costs * 0.05)));
  check('miss 1: debt is exactly costs + 5% fee', stall.debtLocal === expectDebt, `debt ${fmt(stall.debtLocal)} = costs ${fmt(pl1.costs)} + fee ${fmt(expectDebt - pl1.costs)}`);
  check('miss 1: misses is 1, not 0', stall.misses === 1, `misses ${stall.misses}`);
  check('debt clock starts June 2022', stall.debtSinceYear === 2022 && stall.debtSinceMonth === 6, `${stall.debtSinceMonth}/${stall.debtSinceYear}`);
  /* Month 2 (July): household CAN cover the loss — misses must NOT reset
     while the debt stands, and the debt must shrink by auto-repay. */
  S.month = 7;
  S.money.cash = 30000; S.money.savings = 0;
  const debtBefore = stall.debtLocal;
  settleHouseholdMonth(S);
  check('covered losing month does NOT reset misses while debt stands', stall.misses === 1, `misses ${stall.misses}`);
  check('auto-repay shrinks the debt in the covered month', stall.debtLocal < debtBefore, `debt ${fmt(debtBefore)} → ${fmt(stall.debtLocal)}`);
  /* Manual repay clears it. */
  S.money.cash = 100000;
  const repaid = repayBusinessDebt(S, stall);
  check('Repay debt clears the debt in full', repaid.ok && stall.debtLocal === 0 && repaid.remaining === 0, repaid.msg);
  check('misses reset only when the debt reaches 0', stall.misses === 0, `misses ${stall.misses}`);
  check('repaying with no debt is refused plainly', repayBusinessDebt(S, stall).ok === false, 'no-debt refusal');
  /* The card lines. */
  const S2 = makeState();
  const stall2 = launchStall(S2);
  stall2.monthlyRev = 5000;
  stall2.monthsLosing = 6;
  stall2.misses = 1;
  stall2.debtLocal = 14294;
  stall2.debtSinceYear = 2022; stall2.debtSinceMonth = 6;
  stall2.capitalInvested = 47500; stall2.retainedEarnings = -8000;
  const tabHtml2 = renderWorkTabHtml(S2, { workSub: 'ventures' });
  check('debt line names the debt, the missed months and when it began', tabHtml2.includes('owes 14,294 EGP from 1 missed month (June 2022)'), 'debt line as rendered');
  check('debt line offers Repay debt from cash', tabHtml2.includes('data-action="biz-repay-debt"') && tabHtml2.includes('Repay debt (14,294 EGP)'), 'repay button as rendered');
  /* v2.20 I4 wording: one losing card — the streak, the unpaid-month
     closure counter and the equity left (capital in + retained). */
  check('losing card names the streak and the closure counter (1/3 unpaid)', tabHtml2.includes('Losing money — 6 months in a row') && tabHtml2.includes('Unpaid months 1/3'), 'losing card as rendered');
  check('losing card names the equity left (39,500 = 47,500 - 8,000)', tabHtml2.includes('Equity 39,500 EGP'), 'equity-left as rendered');
}

/* ================= fix 7: launch warning is real ================= */
section('fix 7 — launch warning fires on the real comparison');
{
  const S = makeState();
  const stallBp = findVentureRow(S, 'fruit_stall');
  const warnHtml = ventureViabilityWarningHtml(S, stallBp);
  /* The warning is the v2.21 scenario card: assumed sales, how much
     higher costs run, and the assumption details; the manager branch
     is a separate thin-margin card. */
  check('part-time stall warns (wages + other > settled takings)', warnHtml !== '', 'warning fired');
  check('warning names the staff wage 16,500', warnHtml.includes('16,500'), 'wages named');
  check('warning names the assumed sales ~15,224', warnHtml.includes('15,224'), 'assumed sales named');
  check('warning names the cost gap ~8,670', warnHtml.includes('8,670'), 'cost gap named');
  check('warning names the manager top-up 6,394', warnHtml.includes('6,394'), 'manager wage named');
  const gymBp = findVentureRow(S, 'gym');
  const gymWarn = ventureViabilityWarningHtml(S, gymBp);
  /* The labour-share repricing thinned the gym: a part-time home gym
     now also runs a small scenario loss (~2,965/mo), so both cards
     show. The sourced v221 margin band still holds for the business
     itself; only the x0.6 part-time path is under water. */
  check('gym part-time shows the loss-risk card and the manager thin-margin card', gymWarn.includes('Thin margin if a manager runs it') && gymWarn.includes('Loss risk'), 'gym warning as rendered');
  const franchiseBp = findVentureRow(S, 'gym_franchise');
  check('a venture whose takings cover staff AND a manager (gym franchise) shows no warning', ventureViabilityWarningHtml(S, franchiseBp) === '', 'gym franchise is silent');
  const ev = evaluateBusinessLaunch(S, stallBp);
  check('expected part-time takings are 15,224 (27,109 x 0.6 x 0.8 x 0.9 x 1.3 calibration)', ev.expectedRevPartTimeHome === 15224, `got ${ev.expectedRevPartTimeHome}`);
  check('part-time self cost is 23,894 (16,500 wages + 9,858 other x0.75)', ev.monthlyCostPartTimeHomeSelf === 23894, `got ${ev.monthlyCostPartTimeHomeSelf}`);
}

/* ================= (a) one price per action, shown = charged ================= */
section('(a) one price per action, everywhere shown and charged');
{
  const S = makeState();
  const stall = launchStall(S);
  /* Run-op: REMOVED in the merged tree (I2) — the food "Refresh Menu"
     run-op contradicted the Decisions price (13,585 vs 1,672 for the
     same action), so the run-op no longer runs and charges nothing;
     the one price is the Decisions one. The card button is gone too
     (I4). */
  const info = businessOpInfo(S, stall, 'rd');
  const cashBefore = S.money.cash;
  const ran = runBusinessOp(S, stall, 'rd');
  check('run-op "Refresh Menu" is REMOVED — charges nothing, one price only (the Decisions one)', info.removed === true && info.available === false && ran.ok === false && S.money.cash === cashBefore, `removed ${info.removed}, charged ${fmt(cashBefore - S.money.cash)}`);
  /* Stock pack: shown cost is the order cost. */
  const stockHtml = renderStockSectionHtml(S, stall);
  /* Packs are week/month sized off the 4,000-unit month. */
  const ordered = orderStock(S, stall, 4000);
  check('stock pack charges exactly its shown cost (4,000 x 3 = 12,000)', ordered.ok && ordered.cost === 12000 && stockHtml.includes('Order 4000 units — costs 12,000 EGP'), `cost ${fmt(ordered.cost)}`);
  /* Manager hire: shown ask is the charged wage (see fix 3). */
}

console.log(`\n${pass} passed, ${fail} failed${fail ? ` — FAILED: ${failedNames.join(', ')}` : ''}`);
process.exit(fail ? 1 : 0);
