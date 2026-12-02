/* v492 Phase A slice: buy a plot, build one apartment block on a real month timeline with staged payments, and
   hand the finished units to the Real Estate tab with a size, a monthly rent and a sale price, each of which the
   player can rent out or sell.
   Money is in the country's own currency for the era. Every market figure comes from src/data/propertyMarket.js,
   which carries the reviewer's sourced numbers; nothing here invents a price. */
import { getMarket, UNIT_TYPES, unitSizeFor, landIndexFor, constructionFor, cityId } from '../data/propertyMarket.js';
import { nextId, walletMove } from '../core/schema.js';
import { purchase } from '../systems/economyEngine.js';

export function ensurePropertyDev(S) {
  if (!S.propertyDev) S.propertyDev = { plots: [], projects: [], units: [] };
  /* the save keeps the city as a display label; the id is what the market is keyed by, and it is stored beside the
     label on the save so nothing downstream has to guess */
  if (!S.propertyDev.cityId && S.city) S.propertyDev.cityId = cityId(S.city);
  return S.propertyDev;
}

/* Land is a sourced per-city figure from the reviewer's listings (Alexandria 5,000/sqm median, New Cairo 25,000).
   The earlier residual rule is gone: it came out about 4.5x too high against real plots. This stays one function
   so a new measurement swaps in place. */
export function landPricePerSqm(market) {
  if (!market) return null;
  return market.landPricePerSqm ?? null;
}

/* Buildable area is the plot's sqm times the floors the player chooses, so a bigger plot or more floors costs
   more land. Plot price is land per buildable sqm times that area. */
export function plotPrice(market, sizeSqm, floors) {
  const per = landPricePerSqm(market);
  if (per == null) return null;
  return per * sizeSqm * floors;
}

/* Net-to-gross efficiency: corridors, stairs, lifts and the lobby eat 15-20% of gross floor area. 0.82 is an
   ASSUMPTION, not a measured figure, and it is the only place the allowance lives. */
export const NET_TO_GROSS = 0.82;

/* Build time is an ESTIMATE, not a measured figure: six months plus one month per floor for a mid-rise. */
export function buildMonths(floors) { return 6 + Math.max(1, floors); }

/* Construction comes from the city's own figure where it has one, the country's only as a fallback, and a market
   with neither has no build cost at all. */
export function buildCostTotal(market, sizeSqm, floors) {
  const c = constructionFor(market);
  if (!c) return null;
  return Math.round(c.perSqm * sizeSqm * floors);
}

export function buyPlot(S, { country, era, city, sizeSqm, floors }) {
  ensurePropertyDev(S);
  /* the slice keeps building in the player's own country: a cross-border buy would need an exchange rate and a
     second cash book, so it refuses in words instead of charging one currency's price against another's cash */
  if (country !== S.country) return { ok: false, msg: 'You can only build in the country you live in for now.' };
  const market = getMarket(country, era, city);
  if (!market) return { ok: false, msg: 'No land price for this city yet: this country and era has no sourced property figures.' };
  if (!(sizeSqm > 0) || !(floors > 0)) return { ok: false, msg: 'Give the plot a size and at least one floor.' };
  /* a market whose land, construction and sale price describe different products refuses in words */
  if (market.buildRefused) return { ok: false, msg: market.buildRefused };
  /* no construction figure for this city means no build here: land would be bought against a number that is not
     this market's, so the refusal comes before any money moves */
  if (!constructionFor(market)) {
    return { ok: false, msg: 'No construction cost for ' + (city || country) + ' yet, so a build cannot be priced here. The country figure does not stand in for a city that has none.' };
  }
  const cost = plotPrice(market, sizeSqm, floors);
  if (cost == null) {
    /* India's only land figure is a Ready Reckoner floor, a government valuation, so it would show a margin that is
       not real; the market exists but is deliberately left refusing until a market price lands. */
    let msg;
    if (country === 'ind') msg = 'No matched land and new-build price for India yet: the only land figure is a government valuation floor, and it would show a margin that is not real.';
    /* an era other than the anchor has no land price, because land is not scaled off the house price index */
    else if (landIndexFor(country, era) == null && market.fromIndex) msg = 'No land price for ' + era + ': there is no sourced land price index, so land cannot be carried back from 2026. Building here refuses rather than guess.';
    else msg = 'No land price for this city yet, so a project cannot be priced here.';
    return { ok: false, msg };
  }
  if (S.money.cash < cost) return { ok: false, msg: 'Not enough cash for that plot.' };
  const paid = purchase(S, cost, `Bought a ${sizeSqm} m² plot for ${floors} floors`, 'cash', { category: 'housing' });
  if (!paid.ok) return paid;
  const plot = {
    id: nextId(S, 'plot'), country, era, city: city || null, cityId: cityId(city), sizeSqm, floors,
    landCost: cost, landPerSqm: landPricePerSqm(market), currency: market.currency,
    boughtYear: S.year, boughtMonth: S.month
  };
  S.propertyDev.plots.push(plot);
  return { ok: true, msg: `Plot bought for ${cost}.`, plot };
}

/* Bedrooms come from the size, in plain bands: studio under 60 sqm, then one to four bedrooms. */
export function bedsFor(sizeSqm) {
  if (!(sizeSqm > 0)) return null;
  if (sizeSqm < 60) return 0;
  if (sizeSqm < 90) return 1;
  if (sizeSqm < 130) return 2;
  if (sizeSqm < 180) return 3;
  return 4;
}

export function bedLabel(sizeSqm) {
  const b = bedsFor(sizeSqm);
  return b === 0 ? 'studio' : b + ' bed';
}

/* A project is named for its city and its kind, and the player can rename it. Nothing decorative. */
function projectName(S, cityLabel, kindLabel) {
  const base = (cityLabel || 'City') + ' ' + kindLabel;
  const taken = new Set((S.propertyDev.projects || []).map(p => p.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(base + ' ' + n)) n++;
  return base + ' ' + n;
}

export function renameProject(S, projectId, name) {
  const dev = ensurePropertyDev(S);
  const p = dev.projects.find(x => x.id === projectId);
  if (!p) return { ok: false, msg: 'Project not found.' };
  const clean = String(name || '').trim().slice(0, 60);
  if (!clean) return { ok: false, msg: 'Give the project a name.' };
  p.name = clean;
  return { ok: true, msg: 'Renamed to ' + clean + '.' };
}

export function startProject(S, plotId, { unitTypeId = 'apartment' } = {}) {
  ensurePropertyDev(S);
  const plot = S.propertyDev.plots.find(p => p.id === plotId);
  if (!plot) return { ok: false, msg: 'Plot not found.' };
  if (S.propertyDev.projects.some(p => p.plotId === plotId && !p.done)) return { ok: false, msg: 'A build is already running on this plot.' };
  const market = getMarket(plot.country, plot.era, plot.cityId || plot.city);
  if (!market) return { ok: false, msg: 'No sourced property figures for this plot.' };
  if (market.buildRefused) return { ok: false, msg: market.buildRefused };
  if (!constructionFor(market)) return { ok: false, msg: 'No construction cost for this city, so the build cannot be priced.' };
  const unitType = UNIT_TYPES.find(u => u.id === unitTypeId) || UNIT_TYPES[0];
  const unitSizeSqm = unitSizeFor(plot.cityId || plot.city, unitType.id, market);
  const buildArea = plot.sizeSqm * plot.floors;
  const total = buildCostTotal(market, plot.sizeSqm, plot.floors);
  const months = buildMonths(plot.floors);
  const upfront = Math.round(total * 0.1);
  if (S.money.cash < upfront) return { ok: false, msg: 'Not enough cash for the 10% on start.' };
  const paid = purchase(S, upfront, `Broke ground on an apartment block`, 'cash', { category: 'housing' });
  if (!paid.ok) return paid;
  const project = {
    id: nextId(S, 'dev'), plotId, country: plot.country, era: plot.era, city: plot.city, cityId: plot.cityId,
    floors: plot.floors, name: projectName(S, plot.city, 'apartment block'),
    unitTypeId: unitType.id, unitSizeSqm,
    buildArea, buildCostTotal: total, paidSoFar: upfront,
    totalMonths: months, monthsLeft: months, done: false,
    monthlyInstalment: Math.ceil((total - upfront) / months),
    sellableArea: Math.round(buildArea * NET_TO_GROSS),
    unitsPlanned: Math.max(1, Math.floor((buildArea * NET_TO_GROSS) / unitSizeSqm))
  };
  S.propertyDev.projects.push(project);
  return { ok: true, msg: `Build started: ${months} months, ${project.unitsPlanned} units.`, project };
}

/* One month of every build: pay the instalment, then finish and hand over the units. Rented units pay rent. */
export function advancePropertyDevelopment(S) {
  const dev = ensurePropertyDev(S);
  const finished = [];
  for (const p of dev.projects) {
    if (p.done) continue;
    const remaining = p.buildCostTotal - p.paidSoFar;
    const draw = p.monthsLeft <= 1 ? remaining : Math.min(p.monthlyInstalment, remaining);
    if (draw > 0) {
      const paid = purchase(S, draw, `Construction instalment`, 'cash', { category: 'housing' });
      if (paid.ok) {
        p.paidSoFar += draw; p.monthsLeft -= 1; p.stalled = null;
      } else {
        /* a stalled build says why and by how much, and the month does not advance */
        p.stalled = { month: p.monthsLeft, amountDue: draw, shortfall: Math.max(0, draw - S.money.cash), reason: 'Not enough cash for this month\'s construction instalment' };
      }
    } else {
      p.monthsLeft -= 1;
    }
    if (p.monthsLeft <= 0 && p.paidSoFar >= p.buildCostTotal) {
      p.done = true;
      p.doneYear = S.year; p.doneMonth = S.month;
      const market = getMarket(p.country, p.era, p.cityId || p.city);
      /* Unit numbers come from the floor and the position on it: 101, 102, 201 and so on. */
      const perFloor = Math.max(1, Math.ceil(p.unitsPlanned / Math.max(1, p.floors)));
      for (let i = 0; i < p.unitsPlanned; i++) {
        const floor = Math.floor(i / perFloor) + 1;
        const pos = (i % perFloor) + 1;
        dev.units.push({
          id: nextId(S, 'unit'), projectId: p.id, country: p.country, era: p.era, city: p.city, cityId: p.cityId,
          projectName: p.name, number: floor * 100 + pos, floor, beds: bedsFor(p.unitSizeSqm),
          sizeSqm: p.unitSizeSqm,
          monthlyRent: Math.round(market.referenceUnit.rentPerMonth * (p.unitSizeSqm / market.referenceUnit.sizeSqm)),
          salePrice: Math.round(market.newBuildPricePerSqm * p.unitSizeSqm),
          rented: false, sold: false
        });
      }
      finished.push(p);
    }
  }
  for (const u of dev.units) {
    if (u.rented && !u.sold) walletMove(S, u.monthlyRent, `Rent from ${u.sizeSqm} m² unit`, 'housing');
  }
  return { finished };
}

export function rentUnit(S, unitId) {
  const dev = ensurePropertyDev(S);
  const u = dev.units.find(x => x.id === unitId);
  if (!u) return { ok: false, msg: 'Unit not found.' };
  if (u.sold) return { ok: false, msg: 'That unit is sold.' };
  if (u.rented) return { ok: false, msg: 'Already rented.' };
  u.rented = true;
  return { ok: true, msg: `Rented for ${u.monthlyRent} a month.` };
}

export function sellUnit(S, unitId) {
  const dev = ensurePropertyDev(S);
  const u = dev.units.find(x => x.id === unitId);
  if (!u) return { ok: false, msg: 'Unit not found.' };
  if (u.sold) return { ok: false, msg: 'Already sold.' };
  u.sold = true; u.rented = false;
  walletMove(S, u.salePrice, `Sold a ${u.sizeSqm} m² unit`, 'housing');
  return { ok: true, msg: `Sold for ${u.salePrice}.` };
}

export function propertyDevSummary(S) {
  const dev = ensurePropertyDev(S);
  const owned = dev.units.filter(u => !u.sold);
  return {
    plots: dev.plots.length,
    building: dev.projects.filter(p => !p.done).length,
    units: owned.length,
    rented: owned.filter(u => u.rented).length,
    monthlyRent: owned.filter(u => u.rented).reduce((n, u) => n + u.monthlyRent, 0)
  };
}
