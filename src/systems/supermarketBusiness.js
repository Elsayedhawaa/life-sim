import { missingCountry } from '../data/countries.js';
/* v498 THE SUPERMARKET AS A BUSINESS — the floor the player built, staffed from real staff records and run for himself.
   ----------------------------------------------------------------------------
   The unit carries `businessId`, and the business record sits on the unit (`unit.business`) so it travels with the floor
   it belongs to. Its staff array is the game's own business staff shape (businessStaff.js): the same people, roles,
   wages, onboarding charge and severance as every other business. Nothing here keeps a second headcount.

   Letting it and running it are ALTERNATIVES, not both: a floor you run is not let, so the monthly settlement credits
   what the floor makes after wages and after the rent it gives up, and the rent line never runs for that unit. Starting
   to run a let floor is refused until the lease is ended, because the game has no way to end one.

   The wage bill is not charged on top of the trading profit: the operator's margin is after wages (see
   supermarketStaff.js), so wages are shown beside the staffing line as information and are never subtracted twice. */

import { refusedWage } from '../data/supermarketWages.js';
import { businessKindOf, BUSINESS_VOCABULARY } from '../core/businessRecord.js';
import { nextId, walletMove, recordJournal } from '../core/schema.js';
import { hireBusinessEmployee, fireBusinessEmployee, fireAllStaff, ensureStaffArray, totalStaffWages, monthlyMidSalary, roleWageLocal, severanceFor } from './businessStaff.js';
import { gearQuote, seedSupermarketGear, tickSupermarketGear, gearWorking, gearNeeded } from './supermarketGear.js';
import { equipmentQuote } from './companyEquipment.js';
import { ensurePropertyDev, unitRentNow, unitDistrict, unitHeldBy, buildKindCost } from './propertyDev.js';
import { supermarketDemand } from './supermarketDemand.js';
import { supermarketCoverage, supermarketCoverageLine, supermarketRunMonthly } from './supermarketStaff.js';
import { levelForArea, postsForLevel } from '../data/supermarket.js';
import { adsMonth, AD_LEVELS } from '../data/supermarketAds.js';
import { onlineMonth, onlineShareFor, ONLINE_APP } from '../data/supermarketOnline.js';
import { wageFactor, usdRate, convertCurrency } from '../data/economy.js';
import { SCO_LANE, SCO_FROM_LEVEL, scoMonth } from '../data/supermarketSco.js';
import { ONLINE_BASKET } from '../data/supermarketOnline.js';
import { SUPERMARKET_TRADING } from '../data/supermarket.js';

export function supermarketBusiness(unit) {
  return unit && unit.business && unit.businessId ? unit.business : null;
}

/* The roles the floor actually hires, in the order the card lists them. */
export function supermarketRoles(unit) {
  const floorSqm = Number(unit?.sizeSqm) || 0;
  const level = levelForArea(floorSqm);
  return [...new Set(postsForLevel(level, floorSqm).map(p => p.role))];
}

export function openSupermarketBusiness(S, unit) {
  if (!unit) return { ok: false, msg: 'That floor is not on your books.' };
  if (businessKindOf({ typeId: unit.kind }) !== BUSINESS_VOCABULARY.supermarket) return { ok: false, msg: 'Only a supermarket floor can be run this way.' };
  if (unit.sold) return { ok: false, msg: 'That floor is sold.' };
  if (unit.businessId) return { ok: false, msg: 'You already run this floor.' };
  if (unitHeldBy(S, unit)) return { ok: false, msg: 'A business of yours trades from this unit, so it is not run as a supermarket.' };
  if (unit.rented) return { ok: false, msg: 'This floor is rented out. Running it yourself and letting it are alternatives, and a lease cannot be ended here, so this one stays rented out.' };
  if (!(Number(unit.sizeSqm) > 0)) return { ok: false, msg: 'This floor has no area on the save, so it cannot be staffed.' };
  const level = levelForArea(unit.sizeSqm);
  const biz = {
    id: nextId(S, 'biz'),
    typeId: 'supermarket',
    name: `${unit.projectName || 'Your building'} ${unit.number}`,
    unitId: unit.id,
    country: unit.country || S.country,
    figuresCurrency: unit.country || S.country,
    floorSqm: unit.sizeSqm,
    level,
    staff: [],
    employees: 0,
    /* the rota this floor needs is bigger than the twelve-person cap a small venture carries */
    staffCap: supermarketCoverage({ level, floorSqm: unit.sizeSqm, staff: [] }).staffNeeded,
    foundedYear: S.year,
    foundedMonth: S.month
  };
  /* The gear the floor trades with, seeded from the game's own equipment model on the country's mid wage. */
  biz.gearBase = Math.round(monthlyMidSalary(S, biz.country) || 0);
  seedSupermarketGear(S, biz, biz.gearBase);
  unit.business = biz;
  unit.businessId = biz.id;
  const cov = supermarketCoverage(biz);
  recordJournal(S, `You took the ${unit.sizeSqm} m² supermarket floor at ${unit.projectName || 'your building'} to run yourself. It needs ${cov.staffNeeded} people on the work schedule; you have ${cov.staffHave}.`, 'career');
  return { ok: true, msg: `You run ${biz.name} now. It needs ${cov.staffNeeded} people on the work schedule. Nothing trades until they are hired.`, business: biz };
}

export function hireSupermarketStaff(S, unit, roleId) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  const cov = supermarketCoverage(biz);
  const post = cov.posts.find(p => p.role === roleId);
  if (!post) return { ok: false, msg: `This floor does not staff a ${roleId}.` };
  if ((unit.country || S.country) === 'egy' && refusedWage(roleId)) return { ok: false, msg: refusedWage(roleId) };
  if (post.short <= 0) return { ok: false, msg: `The floor already has all the ${roleId}${post.need === 1 ? '' : 's'} it needs.` };
  const res = hireBusinessEmployee(S, biz, roleId);
  if (!res.ok) return res;
  const after = supermarketCoverage(biz);
  return { ok: true, msg: `${res.msg} Staffing now: ${supermarketCoverageLine(after)}.`, employee: res.employee };
}

/* Let one person go. The card sends a role (or a staff id when it has one): a role fires the most recent hire in it, so a
   tap on the rota line always has someone to let go. */
export function fireSupermarketStaff(S, unit, key) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  const staff = ensureStaffArray(S, biz);
  const emp = staff.find(e => e.id === key) || [...staff].reverse().find(e => String(e.role || '').toLowerCase() === String(key || '').toLowerCase());
  if (!emp) return { ok: false, msg: `Nobody on this floor works as a ${key}.` };
  const res = fireBusinessEmployee(S, biz, emp.id);
  if (!res.ok) return res;
  const after = supermarketCoverage(biz);
  return { ok: true, msg: `${res.msg} Staffing now: ${supermarketCoverageLine(after)}.`, severance: res.severance };
}

export function stopRunningSupermarket(S, unit) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  const out = fireAllStaff(S, biz, 'closed');
  const severance = Math.round(Number(out.totalSeverance) || 0);
  unit.business = null;
  unit.businessId = null;
  recordJournal(S, `You stopped running ${biz.name} and let the floor go. Leaving pay ${severance.toLocaleString('en-US')} came out of your own cash.`, 'career');
  return { ok: true, msg: `You stopped running ${biz.name}. Leaving pay ${severance.toLocaleString('en-US')} paid from your own cash. The floor is empty again.`, severance };
}

/* v521 - what a worn or failed piece of gear is costing this month: the same monthly run with the working gear and with all
   of it, so the figure on the card is the difference the settlement actually applies. */
export function gearLoss(S, unit, biz) {
  const gear = gearWorking(biz, S.year * 12 + S.month + 1);
  return gearLossAt(S, unit, biz, gear.factor);
}

/* v523 - the same loss at any working share, so the card can quote what a service would take off the next month from the
   same run the settlement makes. */
export function gearLossAt(S, unit, biz, factor) {
  const cov = supermarketCoverage(biz);
  const gear = { factor, rows: gearWorking(biz, S.year * 12 + S.month + 1).rows };
  if (!(gear.factor < 1)) return { factor: 1, lost: 0, shut: [] };
  const args = { rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: totalStaffWages(biz) };
  const full = supermarketRunMonthly({ ...args, tradingShare: cov.tradingShare });
  const part = supermarketRunMonthly({ ...args, tradingShare: cov.tradingShare * gear.factor });
  const shut = gear.rows.filter(r => r.needed && r.working < r.needed);
  return { factor: gear.factor, lost: Math.max(0, Math.round(full.afterWages - part.afterWages)), shut };
}

/* One month of a floor the player runs: what it makes after wages and after the rent he gave up, credited as one line.
   A short-staffed floor trades only the share of the floor it can actually serve, so the loss shows up in the money. */
export function settleSupermarketMonth(S, unit, biz) {
  const cov = supermarketCoverage(biz);
  const wages = totalStaffWages(biz);
  /* A floor opened before the gear ledger existed gets its lots on the first month it trades, not a blank. */
  if (!biz.equipment) { biz.gearBase = biz.gearBase || Math.round(monthlyMidSalary(S, biz.country) || 0); seedSupermarketGear(S, biz, biz.gearBase); }
  /* Wear first: a failed chiller lot shuts the departments it serves, so it reaches the money in the same month. */
  tickSupermarketGear(biz, S.year * 12 + S.month);
  const gear = gearWorking(biz);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: wages, tradingShare: cov.tradingShare * gear.factor });
  /* a floor in a district with no census population has no demand figure; it makes nothing and costs nothing rather than a made-up loss */
  const tradingMonthly = Math.round(run.afterWages);
  biz.lastMonth = {
    year: S.year, month: S.month,
    trading: tradingMonthly,
    wages,
    wageExcess: Math.round(run.wageExcess),
    turnover: Math.round(run.econ.turnoverMonthly * cov.tradingShare),
    coverage: supermarketCoverageLine(cov),
    share: cov.tradingShare,
    gearFactor: gear.factor
  };
  /* the online month runs on the cash in hand before the floor's own month is credited: a bike is bought with money he has */
  settleOnlineMonth(S, unit, biz, cov);
  settleAdsMonth(S, unit, biz, cov);
  settleScoMonth(S, unit, biz, cov);
  if (tradingMonthly !== 0) walletMove(S, tradingMonthly, `${biz.name}: what the floor made after wages and the rent you gave up`, 'business');
  recordJournal(S, `${biz.name} made ${tradingMonthly} this month after wages and the rent it gave up. ${biz.lastMonth.coverage}.`, 'career');
  return biz.lastMonth;
}


/* v501 THE ONLINE CHANNEL. The costs in the sourced file are 2026 money; a later year scales them by the game's own wage
   index, the same series the staff wages on this floor use. */
export function onlineMoneyFactor(S, unit) {
  const country = unit?.country || S.country || missingCountry();
  const a = wageFactor(country, 2026), b = wageFactor(country, S.year);
  return a > 0 && b > 0 ? b / a : 1;
}

/* What the channel would make this month on this floor, from the same inputs the settlement uses. */
export function onlineProjection(S, unit, biz) {
  const cov = supermarketCoverage(biz);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: 0, tradingShare: cov.tradingShare });
  const on = biz.online || null;
  return onlineMonth({
    turnoverMonthly: run.econ.turnoverMonthly * cov.tradingShare,
    marginPct: SUPERMARKET_TRADING.preRentOperatingMargin,
    year: S.year,
    f: onlineMoneyFactor(S, unit),
    couriersOwned: on ? on.couriers || 0 : 0,
    monthsLive: on ? on.monthsLive || 0 : 0,
    bikesAffordable: Infinity
  });
}

/* v501 — the ordering app is for a floor that is a supermarket and not a corner shop: the apps in the 500-order Cairo study
   are all supermarket chains' (Gourmet, Oscar, Seoudi, Spinneys), and the one package that lists a full range is the
   250,000 one. This is a design choice, not a sourced threshold: the ladder's third rung, 800 m² with departments behind
   counters, is where it opens. */
export const ONLINE_FROM_LEVEL = 3;

export function launchOnline(S, unit) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  if (biz.online) return { ok: false, msg: 'The ordering app is already live.' };
  if ((Number(biz.level) || levelForArea(biz.floorSqm)) < ONLINE_FROM_LEVEL) return { ok: false, msg: `A ${biz.floorSqm} m² floor is a small shop, and the ordering app opens at the supermarket rung, 800 m² with departments behind counters. That is a design choice.` };
  if ((unit.country || S.country) !== 'egy') return { ok: false, msg: 'The online and delivery figures are Egyptian, so there is no ordering app for this country yet.' };
  if (onlineShareFor(S.year) == null) return { ok: false, msg: 'No source puts a figure on online grocery before 2025, so there is no ordering app in ' + S.year + '.' };
  const tier = ONLINE_APP.tiers.find(t => t.fits);
  const cost = Math.round(tier.cost * onlineMoneyFactor(S, unit));
  if ((Number(S.money.cash) || 0) < cost) return { ok: false, msg: `Not enough cash for the ordering app: it costs ${cost.toLocaleString('en-US')} and you hold ${Math.round(Number(S.money.cash) || 0).toLocaleString('en-US')}.` };
  walletMove(S, -cost, `${biz.name}: ordering app built`, 'business');
  biz.online = { tierId: tier.id, year: S.year, month: S.month, couriers: 0, monthsLive: 0, paid: cost };
  recordJournal(S, `${biz.name} put its ordering app live. The app cost ${cost}; couriers and bikes are bought as orders come in.`, 'career');
  return { ok: true, msg: `The ordering app is live for ${biz.name}. It cost ${cost.toLocaleString('en-US')}. Couriers join as orders need them.`, cost };
}

export function settleOnlineMonth(S, unit, biz, cov) {
  if (!biz.online) return null;
  const f = onlineMoneyFactor(S, unit);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: 0, tradingShare: cov.tradingShare });
  const base = {
    turnoverMonthly: run.econ.turnoverMonthly * cov.tradingShare,
    marginPct: SUPERMARKET_TRADING.preRentOperatingMargin, year: S.year, f,
    couriersOwned: biz.online.couriers || 0, monthsLive: biz.online.monthsLive || 0
  };
  const plan = onlineMonth({ ...base, bikesAffordable: Infinity });
  if (!plan) return null;
  /* a bike per new courier comes out of the player's cash first; with too little cash the orders are capped to the couriers owned */
  const unitBike = plan.bikesToBuy > 0 ? plan.bikeCost / plan.bikesToBuy : 0;
  const afford = unitBike > 0 ? Math.floor(Math.max(0, Number(S.money.cash) || 0) / unitBike) : Infinity;
  const m = afford >= plan.bikesToBuy ? plan : onlineMonth({ ...base, bikesAffordable: afford });
  if (m.bikesToBuy > 0) walletMove(S, -Math.round(m.bikeCost), `${biz.name}: ${m.bikesToBuy} motorbike${m.bikesToBuy === 1 ? '' : 's'} for new couriers`, 'business');
  biz.online.couriers = m.couriers;
  biz.online.monthsLive = (biz.online.monthsLive || 0) + 1;
  const net = Math.round(m.net);
  if (net !== 0) walletMove(S, net, `${biz.name}: online orders after couriers and the app`, 'business');
  biz.online.last = { year: S.year, month: S.month, orders: m.orders, couriers: m.couriers, turnover: Math.round(m.turnover), net, capped: m.capped };
  return biz.online.last;
}

/* Take the app down: upkeep stops, the couriers go and the bikes are not resold (no dated resale figure). What was paid is not refunded. */
export function takeOnlineDown(S, unit) {
  const biz = supermarketBusiness(unit);
  if (!biz || !biz.online) return { ok: false, msg: 'There is no ordering app to take down.' };
  const c = biz.online.couriers || 0;
  biz.online = null;
  recordJournal(S, `${biz.name} took its ordering app down. ${c} courier${c === 1 ? '' : 's'} let go; the app and the bikes are not refunded.`, 'career');
  return { ok: true, msg: `The ordering app is down. ${c} courier${c === 1 ? '' : 's'} let go. The app and bikes are not refunded.` };
}


/* v502 — advertising: a monthly spend sized on this floor's own turnover. The spend and the modelled extra margin are one
   wallet line, so a month that does not pay shows as a loss. Wages are not raised by the extra sales (an estimate). */
export function adsProjection(S, unit, biz, levelId) {
  const cov = supermarketCoverage(biz);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: 0, tradingShare: cov.tradingShare });
  return adsMonth({ turnoverMonthly: run.econ.turnoverMonthly * cov.tradingShare, marginPct: SUPERMARKET_TRADING.preRentOperatingMargin, levelId: levelId || (biz.ads && biz.ads.levelId) || 'off', f: onlineMoneyFactor(S, unit) });
}

export function settleAdsMonth(S, unit, biz, cov) {
  if (!biz.ads || biz.ads.levelId === 'off') return null;
  const m = adsProjection(S, unit, biz, biz.ads.levelId);
  const net = Math.round(m.net);
  if (net !== 0) walletMove(S, net, `${biz.name}: advertising, spend against the extra profit left it brought`, 'business');
  biz.ads.last = { year: S.year, month: S.month, spend: Math.round(m.spend), extraMargin: Math.round(m.extraMargin), net, uplift: m.uplift };
  return biz.ads.last;
}

export function setAdsLevel(S, unit, levelId) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  if (!AD_LEVELS.some(l => l.id === levelId)) return { ok: false, msg: 'No such advertising level.' };
  biz.ads = { ...(biz.ads || {}), levelId };
  const m = adsProjection(S, unit, biz, levelId);
  return { ok: true, msg: levelId === 'off' ? 'Advertising is off. No spend, no lift.' : `Advertising set to ${m.level.label.toLowerCase()}: the spend is taken each month and the lift, an estimate, lasts only while it runs.` };
}


/* v503 — self-checkout lanes. A lane replaces a manned till; one attendant (a cashier post) watches four. The lane price
   is a modelled conversion, the loss is the sourced per-transaction loss, and the wage saving shows only where the rota's
   wages exceed the sourced margin, because that margin already pays the operator's wages. */
export function scoLanePrice(S, unit) {
  const country = unit?.country || S.country || missingCountry();
  return Math.round(SCO_LANE.usd * usdRate(country, 2026) * onlineMoneyFactor(S, unit));
}
export function scoProjection(S, unit, biz, lanes) {
  const cov = supermarketCoverage(biz);
  const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: 0, tradingShare: cov.tradingShare });
  const f = onlineMoneyFactor(S, unit);
  const country = unit?.country || S.country || missingCountry();
  return scoMonth({ turnoverMonthly: run.econ.turnoverMonthly * cov.tradingShare, tillsTotal: cov.tillsTotal, lanes: lanes == null ? (biz.sco?.lanes || 0) : lanes, basket: ONLINE_BASKET.value * f, egpPerEur: usdRate(country, 2026) / usdRate('deu', 2026) * f });
}
export function addScoLane(S, unit) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  if ((unit.country || S.country) !== 'egy') return { ok: false, msg: 'The lane price is converted at the Egyptian rate, so there are no self-checkout lanes for this country yet.' };
  const level = Number(biz.level) || levelForArea(biz.floorSqm);
  if (level < SCO_FROM_LEVEL) return { ok: false, msg: `A ${biz.floorSqm} m² floor is too small for self-checkout: it opens at the large supermarket rung, 1,500 m². That is a design choice.` };
  const cov = supermarketCoverage(biz);
  const lanes = biz.sco?.lanes || 0;
  if (lanes >= cov.tillsTotal - 1) return { ok: false, msg: `The floor has ${cov.tillsTotal} tills and keeps one manned, so ${lanes} lanes is the most.` };
  const cost = scoLanePrice(S, unit);
  if ((Number(S.money.cash) || 0) < cost) return { ok: false, msg: `Not enough cash for a self-checkout lane: it costs ${cost.toLocaleString('en-US')} and you hold ${Math.round(Number(S.money.cash) || 0).toLocaleString('en-US')}.` };
  walletMove(S, -cost, `${biz.name}: self-checkout lane ${lanes + 1}`, 'business');
  biz.sco = { lanes: lanes + 1, paid: (biz.sco?.paid || 0) + cost };
  recordJournal(S, `${biz.name} put in self-checkout lane ${lanes + 1} for ${cost}.`, 'career');
  return { ok: true, msg: `Lane ${lanes + 1} is in for ${cost.toLocaleString('en-US')}. One attendant watches four lanes, so the cashier posts drop; the work schedule on the card has changed.`, cost };
}
export function settleScoMonth(S, unit, biz, cov) {
  if (!biz.sco || !biz.sco.lanes) return null;
  const m = scoProjection(S, unit, biz);
  const loss = Math.round(m.loss);
  if (loss > 0) walletMove(S, -loss, `${biz.name}: losses at the self-checkout lanes`, 'business');
  biz.sco.last = { year: S.year, month: S.month, loss, tx: Math.round(m.tx) };
  return biz.sco.last;
}

/* What one more lane does to the floor's month, in cash: the trading the extra cashier cover brings (a floor short of
   cashiers opens more of itself), less the lane's losses. Read from the same coverage the settlement uses. */
export function scoMonthDelta(S, unit, biz, lanes) {
  const wages = totalStaffWages(biz);
  const monthFor = n => {
    const b = { ...biz, sco: { lanes: n } };
    const cov = supermarketCoverage(b);
    const run = supermarketRunMonthly({ rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country: unit.country || S.country, wageBillMonthly: wages, tradingShare: cov.tradingShare });
    return run.afterWages - scoProjection(S, unit, b, n).loss;
  };
  return monthFor(lanes) - monthFor(lanes - 1);
}


/* v505 — growing a floor: take a vacant unit of the same building in. The floor's area, rent and sale value become the sum,
   the rung is read again from the new area, and only the gear the extra area needs is bought. The absorbed unit leaves the
   building's list, so the building's totals (area, rent, sale value) stay what they were. The cost of knocking through has
   no dated Egyptian figure and is not charged. */
export function growCandidates(S, unit) {
  const dev = ensurePropertyDev(S);
  return dev.units.filter(u => u.id !== unit.id && u.projectId === unit.projectId && u.kind === 'supermarket' && !u.sold && !u.rented && !u.businessId && Number(u.sizeSqm) > 0);
}
function gearForGrowth(S, biz, newLevel, newArea) {
  const oldNeed = biz.gearNeeded || gearNeeded(Number(biz.level) || 1, biz.floorSqm);
  const newNeed = gearNeeded(newLevel, newArea);
  const now = S.year * 12 + S.month;
  const lots = [];
  let cost = 0, serial = biz.equipment ? biz.equipment.serial || 0 : 0;
  for (const [type, q] of Object.entries(newNeed)) {
    const add = Math.max(0, q - (oldNeed[type] || 0));
    if (!add) continue;
    const split = type === 'machine' || type === 'computer' ? add : 1;
    const perLot = Math.max(1, Math.round(add / split));
    for (let i = 0; i < split; i++) {
      const quote = gearQuote(S, biz.gearBase ? biz : { ...biz, gearBase: Math.round(monthlyMidSalary(S, biz.country) || 0) }, type, 'standard', perLot);
      if (!quote) continue;
      lots.push({ ...quote, id: 'gear_' + (++serial), type, bookValue: quote.cost, age: 0, bought: now - 1, condition: 100 });
      cost += quote.cost;
    }
  }
  return { lots, cost: Math.round(cost), newNeed, serial };
}
export function growPreview(S, unit, neighbour) {
  const biz = supermarketBusiness(unit);
  const area = (Number(unit.sizeSqm) || 0) + (Number(neighbour.sizeSqm) || 0);
  const level = levelForArea(area);
  const g = gearForGrowth(S, biz, level, area);
  const after = supermarketCoverage({ ...biz, floorSqm: area, level });
  const before = supermarketCoverage(biz);
  return { area, level, gearCost: g.cost, rentAdded: Math.round(unitRentNow(S, neighbour)), extraStaff: after.staffNeeded - before.staffNeeded, staffNeeded: after.staffNeeded };
}
export function growFloor(S, unit, neighbourId) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  const nb = growCandidates(S, unit).find(u => u.id === neighbourId);
  if (!nb) return { ok: false, msg: 'That unit is not empty any more, so it cannot be taken in.' };
  const pv = growPreview(S, unit, nb);
  /* a floor opened before the gear ledger existed gets its lots now, for the area it has, before the new area is added */
  if (!biz.equipment) { biz.gearBase = biz.gearBase || Math.round(monthlyMidSalary(S, biz.country) || 0); seedSupermarketGear(S, biz, biz.gearBase); }
  if ((Number(S.money.cash) || 0) < pv.gearCost) return { ok: false, msg: `Not enough cash for the gear the extra ${nb.sizeSqm} m² needs: ${pv.gearCost.toLocaleString('en-US')}, and you hold ${Math.round(Number(S.money.cash) || 0).toLocaleString('en-US')}.` };
  const g = gearForGrowth(S, biz, pv.level, pv.area);
  if (pv.gearCost > 0) walletMove(S, -pv.gearCost, `${biz.name}: gear for the ${nb.sizeSqm} m² taken in`, 'business');
  biz.equipment.lots.push(...g.lots);
  biz.equipment.serial = g.serial;
  biz.gearNeeded = g.newNeed;
  const dev = ensurePropertyDev(S);
  unit.sizeSqm = pv.area;
  unit.monthlyRent = (Number(unit.monthlyRent) || 0) + (Number(nb.monthlyRent) || 0);
  unit.salePrice = (Number(unit.salePrice) || 0) + (Number(nb.salePrice) || 0);
  unit.absorbed = [...(unit.absorbed || []), { id: nb.id, number: nb.number, sizeSqm: nb.sizeSqm, monthlyRent: nb.monthlyRent, salePrice: nb.salePrice, year: S.year, month: S.month }];
  dev.units = dev.units.filter(u => u.id !== nb.id);
  biz.floorSqm = pv.area; biz.level = pv.level;
  biz.staffCap = pv.staffNeeded;
  recordJournal(S, `${biz.name} took unit ${nb.number} in. It is now a ${pv.area} m² floor and needs ${pv.staffNeeded} people on the work schedule.`, 'career');
  return { ok: true, msg: `${biz.name} is now ${pv.area} m². The work schedule needs ${pv.staffNeeded} people, gear for the new area cost ${pv.gearCost.toLocaleString('en-US')}.`, ...pv };
}

/* v526 A NEW FLOOR BUILT ONTO THE BUILDING. Same plate as the floor, built at the sourced supermarket build band per m² in
   the year played (buildKindCost, the figure the original build was charged on), plus the gear the extra area needs. The
   floor is then taken in exactly as a vacant neighbour is. The 8,000 m² ceiling stays refused. */
export function newFloorPreview(S, unit) {
  const biz = supermarketBusiness(unit);
  const country = unit?.country || S.country;
  if (!biz) return { ok: false, refusal: 'You do not run this floor.' };
  const band = buildKindCost(unit.district || null, 'supermarket', country, S.year);
  if (!band) return { ok: false, refusal: 'No dated construction cost for a supermarket floor here, so a new floor is not priced.' };
  const plate = Math.max(1, Math.round((Number(unit.sizeSqm) || 0) / Math.max(1, (unit.absorbed || []).length + 1)));
  const area = (Number(unit.sizeSqm) || 0) + plate;
  if (area > 8000) return { ok: false, refusal: 'A floor above 8,000 m² is refused: no dated Egyptian store size was found at that scale.' };
  const per = (Number(unit.sizeSqm) || 1);
  const nb = { id: 'new', number: 'new', sizeSqm: plate, monthlyRent: (Number(unit.monthlyRent) || 0) * plate / per, salePrice: (Number(unit.salePrice) || 0) * plate / per, moneyYear: unit.moneyYear, country: unit.country, district: unit.district };
  const pv = growPreview(S, unit, nb);
  const buildCost = Math.round(band.perSqm * plate);
  return { ok: true, plate, area, perSqm: band.perSqm, buildCost, gearCost: pv.gearCost, total: buildCost + pv.gearCost, rentAdded: pv.rentAdded, extraStaff: pv.extraStaff, nb, source: band.source || null };
}
export function buildNewFloor(S, unit) {
  const biz = supermarketBusiness(unit);
  if (!biz) return { ok: false, msg: 'You do not run this floor.' };
  const pv = newFloorPreview(S, unit);
  if (!pv.ok) return { ok: false, msg: pv.refusal };
  if ((Number(S.money.cash) || 0) < pv.total) return { ok: false, msg: `Not enough cash for the new floor: ${pv.total.toLocaleString('en-US')} (build ${pv.buildCost.toLocaleString('en-US')} + gear ${pv.gearCost.toLocaleString('en-US')}), and you hold ${Math.round(Number(S.money.cash) || 0).toLocaleString('en-US')}.` };
  const dev = ensurePropertyDev(S);
  const nb = { ...pv.nb, id: nextId(S, 'unit'), number: 'new', projectId: unit.projectId, projectName: unit.projectName, kind: 'supermarket', era: unit.era, city: unit.city, cityId: unit.cityId, floor: 99, rented: false, sold: false, built: { year: S.year, month: S.month, cost: pv.buildCost } };
  walletMove(S, -pv.buildCost, `${biz.name}: new ${pv.plate} m² floor built`, 'business');
  dev.units.push(nb);
  const r = growFloor(S, unit, nb.id);
  if (!r.ok) { dev.units = dev.units.filter(u => u.id !== nb.id); walletMove(S, pv.buildCost, `${biz.name}: new floor refunded`, 'business'); return r; }
  return { ok: true, msg: `${biz.name} built a ${pv.plate} m² floor for ${pv.buildCost.toLocaleString('en-US')} and is now ${pv.area} m². Gear ${pv.gearCost.toLocaleString('en-US')}.`, ...pv };
}

/* v526f THE ROTA A PLAYER CAN ACTUALLY REACH. Every post that can be hired is filled in a copy of the staff; a post the game
   can never fill (a butcher has no sourced wage) stays empty, and is named. Every "full rota" figure on the card is run on
   this, never on a rota that counts a post nobody can hire. */
function reachableRota(S, unit, biz, floorSqm, level) {
  const country = unit.country || S.country;
  const refused = r => country === 'egy' && !!refusedWage(r);
  const copy = { ...biz, floorSqm, level, staff: [...(biz.staff || [])] };
  const hires = {};
  for (let i = 0; i < 200; i++) {
    const c = supermarketCoverage(copy);
    const p = c.posts.find(x => x.short > 0 && !refused(x.role));
    if (!p) break;
    copy.staff.push({ role: p.role });
    hires[p.role] = (hires[p.role] || 0) + 1;
  }
  const cov = supermarketCoverage(copy);
  const people = Object.values(hires).reduce((n, c) => n + c, 0);
  const wages = Object.entries(hires).reduce((n, [r, c]) => n + c * roleWageLocal(S, r, country, biz), 0);
  const upfront = Object.entries(hires).reduce((n, [r, c]) => n + c * hireCostNow(S, unit, biz, r), 0);
  const unfillable = cov.posts.filter(p => p.short > 0 && refused(p.role)).map(p => ({ role: p.role, count: p.short }));
  return { cov, hires, people, wages, upfront, unfillable };
}

/* v526 WHAT IS HOLDING THE FLOOR BACK. One function, read by the card line and the buttons. It prices each cause with the
   same calculations the settlement uses (coverage, gear loss, demand against floor capacity) and names the one that costs
   the most a month, with the fix and what the fix costs: a hire is the sourced wage, a till is the dated till price moved to
   the year played, a floor is a neighbouring vacant floor at its gear price and the rent given up. */
export function floorHoldBack(S, unit, biz) {
  if (!unit || !biz) return null;
  const country = unit.country || S.country;
  const cov = supermarketCoverage(biz);
  const args = { rentMonthly: unitRentNow(S, unit), floorSqm: unit.sizeSqm, district: unitDistrict(S, unit), year: S.year, country, wageBillMonthly: totalStaffWages(biz) };
  const now = supermarketRunMonthly({ ...args, tradingShare: cov.tradingShare * gearWorking(biz, S.year * 12 + S.month + 1).factor });
  const causes = [];
  const reach = reachableRota(S, unit, biz, unit.sizeSqm, cov.level);
  if (reach.people > 0) {
    const people = reach.people;
    const wages = reach.wages;
    const full = supermarketRunMonthly({ ...args, wageBillMonthly: args.wageBillMonthly + wages, tradingShare: reach.cov.tradingShare * gearWorking(biz, S.year * 12 + S.month + 1).factor });
    const gain = Math.round(full.afterWages - now.afterWages);
    const tills = cov.tillsShut;
    causes.push({ kind: 'hire', lostMonthly: Math.max(0, gain), costMonthly: Math.round(wages), people, unfillable: reach.unfillable, text: tills > 0 ? `${tills} till${tills === 1 ? ' is' : 's are'} shut for want of cashiers` : `${people} post${people === 1 ? ' is' : 's are'} empty` });
  }
  const g = gearLoss(S, unit, biz);
  if (g && g.lost > 0) causes.push({ kind: 'gear', lostMonthly: g.lost, text: 'equipment is down' });
  /* THE FLOOR'S SHARE. Takings are the district's supermarket spend times the share this floor wins against the competing
     floor area, so a small floor in a big district is held back by its size, not by its tills. The fix is priced by running the
     same calculation again on the bigger floor: full rota both sides, rent given up for the added area, the added wages. */
  const d = now.econ.demand;
  if (d && d.ok) {
    const nf = newFloorPreview(S, unit);
    const c = growCandidates(S, unit)[0] || null;
    const pvN = c ? growPreview(S, unit, c) : null;
    const area = pvN ? pvN.area : (nf.ok ? nf.area : null);
    const rentAdd = pvN ? pvN.rentAdded : (nf.ok ? nf.rentAdded : 0);
    if (area) {
      const covAfter = supermarketCoverage({ ...biz, floorSqm: area, level: levelForArea(area) });
      const reachNow = reachableRota(S, unit, biz, unit.sizeSqm, cov.level);
      const reachAfter = reachableRota(S, unit, biz, area, levelForArea(area));
      const before = supermarketRunMonthly({ ...args, wageBillMonthly: args.wageBillMonthly + reachNow.wages, tradingShare: reachNow.cov.tradingShare });
      const after = supermarketRunMonthly({ ...args, floorSqm: area, rentMonthly: args.rentMonthly + rentAdd, wageBillMonthly: args.wageBillMonthly + reachAfter.wages, tradingShare: reachAfter.cov.tradingShare });
      const gain = Math.round(after.afterWages - before.afterWages);
      /* what the posts nobody can fill cost against a floor that had them: the same run with the share at 1 */
      const ideal = supermarketRunMonthly({ ...args, floorSqm: area, rentMonthly: args.rentMonthly + rentAdd, wageBillMonthly: args.wageBillMonthly + reachAfter.wages, tradingShare: 1 });
      const unfillableCost = Math.round(ideal.afterWages - after.afterWages);
      const dAfter = after.econ.demand;
      const cost = pvN ? pvN.gearCost : (nf.ok ? nf.total : null);
      /* THE GAIN IS FOR A FULL ROTA, AND THE MONTH AFTER THE BUILD IS NOT: the bigger floor needs more people than the floor
         has, and a till with no cashier is shut. So the same run is made again with the people he has today on the bigger floor
         (and its gear, which is bought with it), and the difference is what the month does until he hires. */
      const hireN = reachAfter.people;
      const hireUpfront = reachAfter.upfront;
      const hireWages = reachAfter.wages;
      const nowRun = supermarketRunMonthly({ ...args, tradingShare: cov.tradingShare * gearWorking(biz, S.year * 12 + S.month + 1).factor });
      const stopgap = supermarketRunMonthly({ ...args, floorSqm: area, rentMonthly: args.rentMonthly + rentAdd, wageBillMonthly: args.wageBillMonthly, tradingShare: covAfter.tradingShare });
      const untilHired = Math.round(stopgap.afterWages - nowRun.afterWages);
      if (gain > 0 && dAfter && dAfter.ok) causes.push({ kind: 'floor', unfillable: reachAfter.unfillable, unfillableCost, hireN, hireUpfront: Math.round(hireUpfront), hireWages: Math.round(hireWages), untilHired, lostMonthly: gain, takingsAddMonthly: Math.round((dAfter.soldYear - d.soldYear) / 12), shareNow: d.capture, shareAfter: dAfter.capture, walkOutMonthly: Math.round(d.walkOutMonthly), neighbourId: c ? c.id : null, area, gearCost: pvN ? pvN.gearCost : null, rentAdded: rentAdd, cost, paybackMonths: cost && gain > 0 ? Math.ceil((cost + hireUpfront) / gain) : null, newFloor: c ? null : nf, text: 'the floor wins only a small share of what people nearby spend on supermarkets' });
    }
  }
  /* what the floor is losing now (a shut till, down gear) is fixed before a bigger floor is offered: the floor is an
     opportunity, not a loss, and a bigger floor with shut tills only widens them */
  causes.sort((a, b) => (a.kind === 'floor') - (b.kind === 'floor') || b.lostMonthly - a.lostMonthly);
  return { top: causes[0] || null, causes };
}

/* v526c THE MONEY A CLICK MOVES, printed on the button. Each of these is the same sum the action charges: a hire costs one
   month's wage up front (hireBusinessEmployee), letting one go pays severance on the person fired (fireBusinessEmployee,
   the most recent hire in the role, the one fireSupermarketStaff picks), stopping pays severance on everyone. */
export function hireCostNow(S, unit, biz, role) {
  const country = unit.country || S.country;
  const wage = Math.round(convertCurrency(roleWageLocal(S, role, biz.country || country, biz), biz.country || country, biz.figuresCurrency || biz.country || S.country, S.year));
  return Math.round(convertCurrency(wage, biz.figuresCurrency || biz.country || S.country, S.country, S.year));
}
function severanceCharge(S, biz, emp) {
  const sev = severanceFor(S, biz, emp);
  return { amount: Math.round(convertCurrency(sev.amount, biz.figuresCurrency || biz.country || S.country, S.country, S.year)), months: sev.months };
}
export function letGoCostNow(S, unit, biz, role) {
  const emp = [...(biz.staff || [])].reverse().find(e => String(e.role || '').toLowerCase() === String(role || '').toLowerCase());
  return emp ? severanceCharge(S, biz, emp) : null;
}
export function stopCostNow(S, unit, biz) {
  return (biz.staff || []).reduce((n, e) => n + severanceCharge(S, biz, e).amount, 0);
}
