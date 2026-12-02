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
  if (!market) return { ok: false, msg: 'No sourced prices for ' + (city || country) + ' in ' + era + ', so a plot cannot be priced here.' };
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
    if (country === 'ind') msg = 'No matched land and new-build price for India in ' + era + ' yet: the only land figure is a government valuation floor, and it would show a margin that is not real.';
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

/* A building's mix is fixed by its own seed, so the same building always hands over the same units and two
   buildings in the same city do not hand over the same stack. */
function hash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

/* The units a building hands over: one per planned unit, with the total sellable area shared out by position and
   floor rather than every unit being the same size. Ground floor can be shops or an office in Egypt; those carry no
   sourced rent or sale price here, so they are labelled and left unlet rather than priced off a flat's numbers. */
export function planUnits(project, market) {
  const total = Math.max(1, project.unitsPlanned);
  const floors = Math.max(1, project.floors || 1);
  const perFloor = Math.max(1, Math.ceil(total / floors));
  const rand = rng(project.mixSeed || 1);
  /* the units share the area the planned unit count covers, so a building still sells the same total area it did
     before the mix existed; the leftover above the unit count is not a unit and is not sold */
  const targetArea = total * project.unitSizeSqm;
  const isEgypt = Boolean(market && market.currency === 'EGP');
  const groundCommercial = isEgypt && floors >= 2 && rand() < 0.5;
  const groundKind = rand() < 0.5 ? 'shop' : 'office';
  /* units are spread over every floor the building has, so a five-floor block does not leave its top floor empty */
  const perFloorCount = [];
  const floorOf = i => Math.min(floors, Math.floor(i * floors / total) + 1);
  for (let i = 0; i < total; i++) perFloorCount[floorOf(i)] = (perFloorCount[floorOf(i)] || 0) + 1;
  const rows = [];
  for (let i = 0; i < total; i++) {
    const floor = floorOf(i);
    const pos = rows.filter(x => x.floor === floor).length + 1;
    const onFloor = perFloorCount[floor];
    const corner = pos === 1 || pos === onFloor;
    const r = rand();
    let w = r < 0.18 ? 0.55 : r < 0.42 ? 0.78 : r < 0.72 ? 1.0 : r < 0.9 ? 1.22 : 1.45;
    if (corner) w *= 1.08;
    if (floor === floors && onFloor > 1) w = Math.max(w, 1.6);
    rows.push({ floor, pos, corner, w, commercial: groundCommercial && floor === 1 });
  }
  const sumW = rows.reduce((n, x) => n + x.w, 0);
  /* Floors differ in price per sqm, but the building as a whole still sells at the sourced price for its area: the
     floor premium is centred on the building, not added on top of the market figure. */
  const rawFactor = f => 1 + 0.005 * (f - 1);
  const avgFactor = rows.reduce((n, x) => n + rawFactor(x.floor), 0) / rows.length;
  const floorFactor = f => rawFactor(f) / avgFactor;
  return rows.map(x => {
    const sizeSqm = Math.max(20, Math.round((x.w / sumW) * targetArea));
    const number = x.floor === 1 ? 100 + x.pos : x.floor * 100 + x.pos;
    return {
      number, floor: x.floor, pos: x.pos, corner: x.corner, commercial: x.commercial,
      kind: x.commercial ? groundKind : 'flat',
      sizeSqm,
      beds: x.commercial ? null : bedsFor(sizeSqm),
      monthlyRent: x.commercial ? null : Math.round(market.referenceUnit.rentPerMonth * (sizeSqm / market.referenceUnit.sizeSqm) * floorFactor(x.floor)),
      salePrice: x.commercial ? null : Math.round(market.newBuildPricePerSqm * sizeSqm * floorFactor(x.floor))
    };
  });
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
    mixSeed: hash32(String(S.seed) + '|' + String(plot.id) + '|' + String(S.propertyDev.projects.length)),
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
      for (const u of planUnits(p, market)) {
        dev.units.push({
          id: nextId(S, 'unit'), projectId: p.id, country: p.country, era: p.era, city: p.city, cityId: p.cityId,
          projectName: p.name, number: u.number, floor: u.floor, beds: u.beds, kind: u.kind, corner: u.corner,
          commercial: u.commercial, sizeSqm: u.sizeSqm,
          monthlyRent: u.monthlyRent, salePrice: u.salePrice,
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
  if (u.commercial) return { ok: false, msg: 'No sourced rent for a ' + (u.kind || 'commercial') + ' here yet, so it is not let.' };
  u.rented = true;
  return { ok: true, msg: `Rented for ${u.monthlyRent} a month.` };
}

export function sellUnit(S, unitId) {
  const dev = ensurePropertyDev(S);
  const u = dev.units.find(x => x.id === unitId);
  if (!u) return { ok: false, msg: 'Unit not found.' };
  if (u.sold) return { ok: false, msg: 'Already sold.' };
  if (u.commercial) return { ok: false, msg: 'No sourced sale price for a ' + (u.kind || 'commercial') + ' here yet, so it is not sold.' };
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
