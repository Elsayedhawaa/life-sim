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
import { getVentureCatalog as getCatalogData } from '../data/ventureCatalog.js';
/* v478: a catalogue can exist as data before settlement and the card are wired to it. Only these ventures settle from their catalogue. */
export const WIRED_CATALOG_VENTURE_IDS = ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym'];
const getVentureCatalog = id => (WIRED_CATALOG_VENTURE_IDS.includes(id) ? getCatalogData(id) : null);
import { formatMoney } from '../data/countries.js';
import { eraUsdCost, eraUsdPrice } from '../data/economy.js';
import { CAFE_LOOKS, EXTRAS_BY_ID, SHOP_TURNS_PER_DAY, SHOP_DAYS, MAX_SEATS, SHOP_WEB_ORDER_SHARE, SHOP_WEB_DELIVERY_USD_2026, shopWebLive } from '../data/cafeShop.js';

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
export function catalogMonth(biz, rawRevenueLocal, localOf, ownerHoursPerWeek = 0, opts = {}) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || typeof localOf !== 'function') return null;
  const lp = usd => Math.max(0.01, Number(localOf(usd)) || 0);
  /* The demand index is read against the OPENING menu only, so adding a dish adds sales instead of moving the same
     money between more lines, and hiding one takes its own sales away. */
  const baseRev = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * lp(i.priceUsd2026), 0);
  if (!(baseRev > 0)) return null;
  const demandIndex = baseRev > 0 ? Math.max(0, rawRevenueLocal) / baseRev : 0;
  const hidden = new Set(biz.menuHidden || []);
  const extras = (biz.menuExtra || []).map(id => EXTRAS_BY_ID[id]).filter(Boolean);
  /* His own items: a name, a price and a cost he typed. His price is his price, so no look multiplier touches it, and the
     demand is the model's own modest line for a dish nobody has ordered yet. */
  const custom = (Array.isArray(biz.menuCustom) ? biz.menuCustom : []).filter(i => i && i.id && !hidden.has(i.id))
    .map(i => ({ id: i.id, label: i.label, priceLocal: Number(i.price) || 0, costLocal: Number(i.cost) || 0, baselineUnitsPerMonth: Number(i.units) || 60, elasticity: -1.2, prepMinutes: 3, prepRole: i.role || 'barista', custom: true }));
  const menu = [...c.items, ...extras, ...custom].filter(i => !hidden.has(i.id));
  /* The look of the place: what people pay for the same cup, and how many of them walk in. */
  const look = shopLook(biz);
  const priceMult = Number(look.priceMult) || 1;
  const trafficMult = Number(look.trafficMult) || 1;
  /* Online ordering: orders the room would not otherwise have served. The courier cost on those orders is returned
     with the month so the settlement charges it once, on the same count. */
  const webOn = (opts && opts.web !== undefined && opts.web !== null) ? !!opts.web : shopWebLive(biz, opts && opts.now);
  const webMult = webOn ? 1 + SHOP_WEB_ORDER_SHARE : 1;
  /* Whole pounds: the per-order figure the screen prints is the figure the month multiplies by, so a player's
     own arithmetic on the screen matches the total beside it. */
  const deliveryEach = Math.max(0, Math.round(lp(SHOP_WEB_DELIVERY_USD_2026)));
  let onlineUnits = 0, onlineRevenue = 0;
  let revenueExact = 0, cogsExact = 0, cogsDefault = 0, unitsTotal = 0;
  const items = menu.map(i => {
    const m = itemPriceMult(biz, i.id);
    const price0 = i.custom ? Math.max(0, i.priceLocal) : lp(i.priceUsd2026);
    const price = i.custom ? price0 : price0 * m * priceMult;
    const unitCost0 = i.custom ? Math.max(0, i.costLocal) : lp(i.unitCostUsd2026);
    const unitsRoom = i.baselineUnitsPerMonth * demandIndex * Math.pow(m, i.elasticity) * trafficMult;
    const unitsExact = unitsRoom * webMult;
    if (webOn) { const o = unitsRoom * SHOP_WEB_ORDER_SHARE; onlineUnits += o; onlineRevenue += o * price; }
    const rev = unitsExact * price;
    unitsTotal += unitsExact;
    revenueExact += rev;
    cogsExact += unitsExact * unitCost0;
    cogsDefault += i.baselineUnitsPerMonth * demandIndex * unitCost0;
    return { id: i.id, label: i.label, role: i.prepRole || null, price: Math.round(price * 100) / 100, unitCost: Math.round(unitCost0 * 100) / 100,
      units: Math.round(unitsExact * 100) / 100, revenue: Math.round(rev), cogs: Math.round(unitsExact * unitCost0), prepMinutes: unitsExact * i.prepMinutes, priceMult: m };
  });
  /* Seats: the room serves seats x turns a day. A menu that asks for more than the room can serve sells the room's
     worth and says it is full, instead of quietly making the shortfall invisible. */
  const seatCap = seatCapUnits(biz);
  const full = seatCap > 0 && unitsTotal > seatCap + 1e-6;
  if (full) {
    const k = seatCap / unitsTotal;
    revenueExact = 0;
    cogsExact = 0;
    for (const it of items) {
      it.units = Math.round(it.units * k * 100) / 100;
      it.revenue = Math.round(it.revenue * k);
      it.cogs = Math.round(it.cogs * k);
      revenueExact += it.units * it.price;
      cogsExact += it.cogs;
    }
    revenueExact = Math.round(revenueExact);
  }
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
  const webOrders = Math.round(onlineUnits);
  const web = { live: webOn, orders: webOrders, revenue: Math.round(onlineRevenue), delivery: webOrders * deliveryEach, deliveryEach };
  return { revenue: Math.max(0, Math.round(revenueExact)), cogsDelta: cogsExact - cogsDefault, web, demandIndex: Math.round(demandIndex * 1000) / 1000, items, bestSellerId: best && best.revenue > 0 ? best.id : null, capacity: shortages, full, seatCap: Math.round(seatCap), seats: look.seats };
}

/* The room's limit in items a month: seats x turns a day x days. Zero means no limit is applied. */
export function seatCapUnits(biz) {
  const seats = Number(shopLook(biz).seats) || 0;
  return seats > 0 ? seats * SHOP_TURNS_PER_DAY * SHOP_DAYS : 0;
}

/* The look the place has now. A shop that never chose one has the plain room, which changes nothing. */
export function shopLook(biz) {
  const shop = (biz && biz.shop) || {};
  const extraSeats = Math.max(0, Math.round(Number(shop.extraSeats) || 0));
  /* A room he fitted himself: its seats and its lift come from what he spent, on the curve the three presets sit on. */
  const own = shop.customRoom;
  if (own && Number(own.seats) > 0) {
    return { id: 'custom', label: 'Your own fit-out', seats: Math.min(MAX_SEATS, Math.round(Number(own.seats)) + extraSeats), priceMult: Number(own.priceMult) || 1, trafficMult: Number(own.trafficMult) || 1, customRoom: true };
  }
  const id = shop.look;
  const found = CAFE_LOOKS.find(l => l.id === id) || CAFE_LOOKS[0];
  return { ...found, seats: Math.min(MAX_SEATS, found.seats + extraSeats) };
}

/* ---------------------------------------------------------------- *
   Step 3: the Products & services card. Reads the catalogue, the player's price moves and the last settled month.
   ---------------------------------------------------------------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
/* v477: a cafe sells food and drink, so its prices and unit costs use the consumer food and drink level; other catalogue ventures keep eraUsdCost. */
export const usesFoodDrinkLevel = typeId => typeId === 'cafe' || typeId === 'restaurant' || typeId === 'bakery';
const localPrice0 = (S, usd, typeId) => Math.max(0.01, Number((usesFoodDrinkLevel(typeId) ? eraUsdPrice : eraUsdCost)(usd, S.country, S.year)) || 0);

/* Set one item's price in local money. Stored as a multiple of the default price so it tracks the currency and the era. */
export function setItemPrice(S, biz, itemId, priceLocal) {
  const c = getVentureCatalog(biz?.typeId);
  const item = c && c.items.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'No such product.' };
  const p = Number(priceLocal);
  if (!(p > 0)) return { ok: false, msg: 'Enter a price above zero.' };
  const price0 = localPrice0(S, item.priceUsd2026, biz.typeId);
  const r = setItemPriceMult(biz, itemId, p / price0);
  if (!r.ok) return r;
  const clamped = Math.abs(r.mult - p / price0) > 1e-9;
  return { ok: true, msg: clamped ? `${item.label} price limited to ${formatMoney(Math.round(price0 * r.mult * 100) / 100, S.country)} (half to double the usual price).` : `${item.label} now ${formatMoney(Math.round(price0 * r.mult * 100) / 100, S.country)}. Customers react from next month.` };
}

export function catalogCardHtml(S, biz) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c) return '';
  const last = biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL : null;
  const money = v => esc(formatMoney(Math.round(v * 100) / 100, S.country));
  const rows = c.items.map(i => {
    const m = itemPriceMult(biz, i.id);
    const price0 = localPrice0(S, i.priceUsd2026, biz.typeId), price = price0 * m, cost = localPrice0(S, i.unitCostUsd2026, biz.typeId);
    const margin = price > 0 ? Math.round((price - cost) / price * 100) : 0;
    const sold = last ? last.items.find(x => x.id === i.id) : null;
    const best = last && last.bestSellerId === i.id;
    const priceStr = (Math.round(price * 100) / 100).toString();
    return `<div class="prod-row${best ? ' prod-best' : ''}" data-item="${esc(i.id)}">
      <div class="prod-name"><strong>${esc(i.label)}</strong>${best ? '<span class="prod-tag">Best seller</span>' : ''}</div>
      <div class="prod-nums"><span>Cost <b>${money(cost)}</b></span><span>Margin <b>${margin}%</b></span><span>Sold last month <b>${sold ? esc(sold.units >= 10 ? Math.round(sold.units).toLocaleString('en-US') : (Math.round(sold.units * 10) / 10).toString()) : 'none yet'}</b></span></div>
      <div class="prod-price"><label>Price<input type="number" inputmode="decimal" step="any" min="0" value="${esc(priceStr)}" data-catalog-price="${esc(i.id)}" aria-label="${esc(i.label)} price"></label><button class="btn btn-sm" data-action="biz-catalog-price" data-biz="${esc(biz.id)}" data-item="${esc(i.id)}">Set</button></div>
    </div>`;
  }).join('');
  const lines = last && Array.isArray(last.capacity) ? last.capacity.map(x => `<div class="biz-alert">${esc(biz.mode === 'part_time' && Number(last.profit) < 0 ? String(x.line).replace(/, so hire an? [^.]*\.$/, ', but this month is already losing money, so fix the month before you hire.') : x.line)}</div>`).join('') : '';
  const total = last ? `<p class="muted prod-total">Sales last month ${money(last.revenue)}, the sum of the items above. Profit before tax ${last.profit < 0 ? '-' : ''}${money(Math.abs(last.profit))} after all costs, goods included.</p>` : '<p class="muted prod-total">Sales by item appear after the first settled month.</p>';
  return `<section class="prod-card"><h4>Products &amp; services</h4><p class="muted">Cost is what one unit costs you. Price moves change how many customers buy: dearer sells fewer, cheaper sells more. Margins are on goods cost only, before wages and rent.</p>${lines}${rows}${total}</section>`;
}

/* ---------------------------------------------------------------- *
   One price system. Cafe and software studio used to carry the older three-item price list (biz.prices, Coffee / Tea /
   Sandwich and the product names), whose high and low prices multiplied revenue in the operations settlement. The
   catalogue replaces it. A saved business that had moved an old price keeps the move: it becomes the multiplier on the
   items it stood for (coffee and tea: the drinks, sandwich: the pastries; for software every old item stands for the
   whole studio, taken as their geometric mean), then the old list is put back to standard and flagged done.
   ---------------------------------------------------------------- */
const DRINK_IDS = ['espresso', 'americano', 'cappuccino', 'latte', 'mocha'];
const PASTRY_IDS = ['croissant', 'cake_slice'];
export function migrateLegacyPrices(biz) {
  if (!biz || !hasCatalog(biz.typeId) || biz.catalogMigrated) return false;
  const ratios = {};
  for (const [id, p] of Object.entries(biz.prices || {})) {
    const std = Number(p && p.standard), price = Number(p && p.price);
    if (std > 0 && price > 0 && Math.abs(price / std - 1) > 1e-9) ratios[id] = price / std;
  }
  const geo = list => list.length ? Math.exp(list.reduce((a, r) => a + Math.log(r), 0) / list.length) : 1;
  const apply = (ids, m) => { if (Math.abs(m - 1) < 1e-9) return; for (const id of ids) if (!(biz.catalogPriceMult && biz.catalogPriceMult[id])) setItemPriceMult(biz, id, m); };
  const moved = Object.entries(ratios);
  if (moved.length) {
    if (biz.typeId === 'cafe') {
      apply(DRINK_IDS, geo([ratios.coffee, ratios.tea].filter(Boolean)));
      apply(PASTRY_IDS, ratios.sandwich || 1);
    } else {
      const all = getVentureCatalog(biz.typeId).items.map(i => i.id);
      apply(all, geo(moved.map(([, r]) => r)));
    }
  }
  for (const p of Object.values(biz.prices || {})) if (p && Number(p.standard) > 0) p.price = p.standard;
  biz.catalogMigrated = true;
  return moved.length > 0;
}

/* The menu at the prices it carries now, using the same settlement call. rawRevenueLocal is rebuilt from the demand
   index the last settled month stored, so the preview and the month that follows cannot disagree. */
export function menuPreview(S, biz, webOverride = undefined) {
  const c = getVentureCatalog(biz?.typeId);
  const pl = biz?.lastPL;
  if (!c || !pl || typeof pl.demandIndex !== 'number') return null;
  const baseRev = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * localPrice0(S, i.priceUsd2026, biz.typeId), 0);
  if (!(baseRev > 0)) return null;
  const preview = catalogMonth(biz, pl.demandIndex * baseRev, usd => localPrice0(S, usd, biz.typeId), 0, { now: { year: S.year, month: S.month }, web: webOverride });
  /* The settled month carries multipliers the menu rows do not (month effects, brand, safety, a reinvest boost). The
     menu is shown on the SAME basis as the takings line by applying the one ratio the settled month itself produced,
     so the menu total is the takings figure and not a second, smaller number beside it. */
  if (preview) {
    const itemsSum = (pl.items || []).reduce((n, i) => n + (Number(i.revenue) || 0), 0);
    const factor = itemsSum > 0 && Number(pl.revenue) > 0 ? Number(pl.revenue) / itemsSum : 1;
    /* The takings figure is the settled month's own revenue, to the digit. The lines are scaled onto that basis and the
       rounding pennies go on the biggest line, so the menu adds up to the takings line exactly and not a pound off. */
    const target = Math.round(Number(pl.revenue) || 0);
    if (target > 0) {
      preview.revenue = target;
      /* Revenue only: the ratio is a money multiplier, not a second demand curve, so the units a line sells stay the
         units the menu asks for. */
      for (const it of preview.items) it.revenue = Math.round(it.revenue * factor);
      let drift = target - preview.items.reduce((n, it) => n + it.revenue, 0);
      if (drift !== 0 && preview.items.length) {
        let big = preview.items[0];
        for (const it of preview.items) if (it.revenue > big.revenue) big = it;
        big.revenue += drift;
      }
    }
    preview.takingsFactor = Math.round(factor * 1000) / 1000;
  }
  return preview;
}

/* One item's local price and cost, from the same conversion the settlement uses. */
export function itemLocalPrices(S, biz, item) {
  if (!item) return null;
  return {
    price: Math.round(localPrice0(S, item.priceUsd2026, biz.typeId) * 100) / 100,
    cost: Math.round(localPrice0(S, item.unitCostUsd2026, biz.typeId) * 100) / 100
  };
}
