/* v579 — WHAT A MONTH AT ANOTHER ADDRESS WOULD ACTUALLY PAY.
   The premises desk used to price each district from the demand chain alone: the district's passing trade times the shop's
   spend a visit, less rent and payroll. That is not what a settled month pays. It leaves out what the rota can serve, what
   the shelf holds, the opening ramp, the goods the shop buys and the bills that run whether or not it sells - his own shop
   pays 33,751 of costs on 33,751 of takings, and a row that ignores that prints a gain no month delivers. So the row is the
   real settlement now: the same month engine, run on a copy of the world with this business moved to that unit on that
   street. Nothing is written to the player's state; the copy is thrown away after one month. */
import { cloneWorld } from '../core/cloneWorld.js';
import { computeBusinessMonthFull } from './businessMonthly.js';
import { listCommercialPremises } from './businessPremises.js';

const CACHE = new Map();
function cacheKey(S, biz, unitId, district) {
  /* A quote is a whole settlement, so it is memoised on everything that can move its answer and thrown away when the month,
     the shop, its shelf or its cash changes. Re-rendering a screen must not re-settle the world five times. */
  return [biz.id, unitId, district || '', S.year, S.month, biz.level, (biz.staff || []).length, biz.lastPL && biz.lastPL.year, biz.lastPL && biz.lastPL.month, Math.round((Number(S.money.cash) || 0) / 500)].join('|');
}

export function districtMonthQuote(S, biz, { unitId, district }) {
  if (!S || !biz || !unitId) return null;
  const key = cacheKey(S, biz, unitId, district);
  if (CACHE.has(key)) return CACHE.get(key);
  const out = quoteUncached(S, biz, unitId, district);
  if (CACHE.size > 60) CACHE.clear();
  CACHE.set(key, out);
  return out;
}

function quoteUncached(S, biz, unitId, district) {
  let temp;
  try { temp = cloneWorld(S); }
  catch (e) { try { temp = JSON.parse(JSON.stringify(S)); } catch (e2) { return null; } }
  const b = ((temp.career && temp.career.businesses) || []).find(x => x && x.id === biz.id);
  if (!b) return null;
  const book = b.figuresCurrency || b.country || temp.country;
  const unit = listCommercialPremises(temp, b.city, b.country || temp.country, book, b, district || null).find(u => u.unitId === unitId);
  if (!unit) return null;
  /* The shop keeps the age it has: the ramp it is already through is its own, not one restarted by the move. */
  const openedYear = Number(b.premises && b.premises.rentedYear) || Number(b.foundedYear) || Number(temp.year);
  const openedMonth = Number(b.premises && b.premises.rentedMonth) || Number(b.foundedMonth) || Number(temp.month);
  b.premises = {
    district: district || null,
    kind: unit.kind,
    unitId: unit.unitId,
    label: unit.label,
    monthlyRentLocal: unit.monthlyRentLocal,
    conditionPct: unit.conditionPct,
    valueLocal: unit.valueLocal,
    rentedYear: openedYear,
    rentedMonth: openedMonth,
    leaseMonthsLeft: unit.kind === 'rented' ? 12 : null,
    lastReviewYear: null,
    lastReviewMonth: null,
    pendingReview: null
  };
  /* v597 - THE ROW IS ONE MONTH ON THE SAME BASIS AS THE SHOP'S OWN MONTH.
     The quote used to play a fit-out month first and quote the month after it, so the shelf the trading month sold from
     had already been drawn down: his own address quoted 23,415 where the real month paid 33,893, and every district
     landed on that same drawn-down figure, which made the whole table read as one number. The row is now the single month
     the engine settles at that address, on the shop as it stands, so the address he is already in lands on the figure his
     own month pays. The fit-out is a separate cost and is not a month of trade, so it is not priced here. */
  let pl = null;
  try { pl = computeBusinessMonthFull(temp, b); } catch (e) { return null; }
  if (!pl) return null;
  const num = v => Math.round(Number(v) || 0);
  return {
    district: district || null,
    unitId: unit.unitId,
    unitLabel: unit.label,
    areaM2: unit.areaM2,
    rent: num(pl.rent),
    revenue: num(pl.revenue),
    goods: num(pl.goods),
    wages: num(pl.wages),
    manager: num(pl.manager),
    payroll: num((Number(pl.wages) || 0) + (Number(pl.manager) || 0)),
    other: num(pl.other),
    costs: num(pl.costs),
    net: num(pl.net),
    tax: num(pl.tax),
    notes: Array.isArray(pl.monthEffectNotes) ? pl.monthEffectNotes.slice(0, 6) : [],
    goodsShortfall: pl.goodsShortfall || null,
    year: Number(pl.year),
    month: Number(pl.month)
  };
}
