/* v473 step 2: settlement from the product catalogue (cafe and software_studio only).
   The monthly revenue of those two ventures is the sum of items sold x price.
   Nothing else about the month changes: the old chain (volatility wave, repeat rate, staff quality, morale,
   premises, buffs, unmanaged slide) still produces one number, and that number becomes the demand index.
   units(item) = baselineUnits x demandIndex x priceMult^elasticity, revenue(item) = units x price.
   At default prices the sum equals the old revenue, so a saved business does not jump; moving an item's price
   changes its units by the item's elasticity. Local prices come from the USD 2026 catalogue through the game's
   own USD-price conversion (eraUsdCost: the country's cost of living, its exchange rate and the year's price level),
   passed in as localOf, so an espresso costs what it plausibly cost in that country and year.
   Seasonality is 1 (the old model has none). Costs are untouched: per-item cost of goods is reported for
   the Products card, not charged a second time.
   Capacity: the prep minutes the month needs against the hours of the staff in each item's role plus the owner's own hours. A
   shortfall is reported with the role's name. It informs; it does not cut revenue, so existing saves keep their numbers. */
import { getVentureCatalog } from '../data/ventureCatalog.js';

export const CATALOG_MIN_PRICE_MULT = 0.5;
export const CATALOG_MAX_PRICE_MULT = 2;
const STAFF_HOURS_PER_MONTH = 160;
const WEEKS_PER_MONTH = 4.345;

export function hasCatalog(typeId) { return !!getVentureCatalog(typeId); }

export function itemPriceMult(biz, itemId) {
  const m = Number(biz?.catalogPriceMult?.[itemId]);
  return Number.isFinite(m) && m > 0 ? Math.min(CATALOG_MAX_PRICE_MULT, Math.max(CATALOG_MIN_PRICE_MULT, m)) : 1;
}

/* The player's price move for one item, as a multiple of the default price. Returns the multiple actually stored. */
export function setItemPriceMult(biz, itemId, mult) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || !c.items.some(i => i.id === itemId)) return { ok: false, msg: 'No such product.' };
  const m = Math.min(CATALOG_MAX_PRICE_MULT, Math.max(CATALOG_MIN_PRICE_MULT, Number(mult)));
  if (!Number.isFinite(m)) return { ok: false, msg: 'Enter a price.' };
  if (!biz.catalogPriceMult) biz.catalogPriceMult = {};
  if (Math.abs(m - 1) < 1e-9) delete biz.catalogPriceMult[itemId]; else biz.catalogPriceMult[itemId] = m;
  return { ok: true, mult: m };
}

function roleLabel(role) { return String(role || 'staff'); }

/* rawRevenueLocal: the old chain's revenue for the month (unrounded). localOf(usd): the local price of a USD 2026 figure.
   ownerHoursPerWeek: the owner's allocated weekly hours. Returns null when the venture has no catalogue. */
export function catalogMonth(biz, rawRevenueLocal, localOf, ownerHoursPerWeek = 0) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || typeof localOf !== 'function') return null;
  const lp = usd => Math.max(0.01, Number(localOf(usd)) || 0);
  const baseRev = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * lp(i.priceUsd2026), 0);
  if (!(baseRev > 0)) return null;
  const demandIndex = baseRev > 0 ? Math.max(0, rawRevenueLocal) / baseRev : 0;
  let revenueExact = 0, cogsExact = 0, cogsDefault = 0;
  const items = c.items.map(i => {
    const m = itemPriceMult(biz, i.id);
    const price0 = lp(i.priceUsd2026);
    const price = price0 * m;
    const unitsExact = i.baselineUnitsPerMonth * demandIndex * Math.pow(m, i.elasticity);
    const rev = unitsExact * price;
    revenueExact += rev;
    cogsExact += unitsExact * lp(i.unitCostUsd2026);
    cogsDefault += i.baselineUnitsPerMonth * demandIndex * lp(i.unitCostUsd2026);
    return { id: i.id, label: i.label, role: i.prepRole || null, price: Math.round(price * 100) / 100, unitCost: Math.round(lp(i.unitCostUsd2026) * 100) / 100,
      units: Math.round(unitsExact * 100) / 100, revenue: Math.round(rev), cogs: Math.round(unitsExact * lp(i.unitCostUsd2026)), prepMinutes: unitsExact * i.prepMinutes, priceMult: m };
  });
  /* capacity per role */
  const need = {};
  for (const it of items) { const r = it.role || 'staff'; need[r] = (need[r] || 0) + it.prepMinutes; }
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  const ownerMinutes = Math.max(0, Number(ownerHoursPerWeek) || 0) * WEEKS_PER_MONTH * 60;
  const shortages = [];
  for (const role of Object.keys(need)) {
    const have = staff.filter(s => String(s.role || '').toLowerCase() === role).length * STAFF_HOURS_PER_MONTH * 60 + ownerMinutes;
    if (need[role] > have + 1e-6) {
      const lackH = Math.ceil((need[role] - have) / 60);
      shortages.push({ role, neededHours: Math.round(need[role] / 60), availableHours: Math.round(have / 60),
        line: `Short of ${roleLabel(role)} hours: ${Math.round(need[role] / 60)} h of work this month, ${Math.round(have / 60)} h available. About ${lackH} h more, so hire a ${roleLabel(role)}.` });
    }
  }
  for (const it of items) delete it.prepMinutes;
  const best = items.reduce((b, it) => (!b || it.revenue > b.revenue ? it : b), null);
  return { revenue: Math.max(0, Math.round(revenueExact)), cogsDelta: cogsExact - cogsDefault, demandIndex: Math.round(demandIndex * 1000) / 1000, items, bestSellerId: best && best.revenue > 0 ? best.id : null, capacity: shortages };
}
