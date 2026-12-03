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
export const WIRED_CATALOG_VENTURE_IDS = ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'roastery_chain'];
/* v557: a roastery is a cafe that roasts. It carries the cafe's product list (drinks and pastries) so the owner can
   build and price a product list at all; before this the Products tab of a roastery had no catalogue to render and
   printed an empty list with no way to add anything. */
const CATALOG_ALIAS = { roastery_chain: 'cafe' };
export function catalogVentureId(typeId) { return CATALOG_ALIAS[typeId] || typeId; }
const getVentureCatalog = id => { const v = catalogVentureId(id); return WIRED_CATALOG_VENTURE_IDS.includes(v) ? getCatalogData(v) : null; };
import { formatMoney } from '../data/countries.js';
import { eraUsdCost, eraUsdPrice, convertCurrency } from '../data/economy.js';
import { settleItemLedger } from './companyItemLedger.js';
import { demandChain, chainLimit } from './companyDemandChain.js';
import { catalogLocalPrice, catalogPriceLocal } from './catalogPrice.js';

export const CATALOG_MIN_PRICE_MULT = 0.5;
export const CATALOG_MAX_PRICE_MULT = 2;
const STAFF_HOURS_PER_MONTH = 160;
const WEEKS_PER_MONTH = 4.345;

export function hasCatalog(typeId) { return !!getVentureCatalog(typeId); }
/* v557 - SHOWING A CATALOGUE IS NOT THE SAME AS SETTLING FROM IT. A roastery shows the cafe's item list so the owner can
   see what it sells, but its month is still the door-chain month; a price box on a list the month does not read is a
   lie. Only a venture whose own id is wired settles from its catalogue. */
export function settlesFromCatalog(typeId) { return WIRED_CATALOG_VENTURE_IDS.includes(String(typeId || '')); }
/* v557 - A ROASTERY SELLS WHAT A ROASTERY SELLS. It settles from the cafe's item list, and the people who make those
   items are the ones it hires: a chef makes the coffee and the food in a roastery, so an item that asks for a barista is
   served by the chef on the rota. Without this the roastery's chain reported zero service and sold nothing. */
const ITEM_ROLE_BY_TYPE = { roastery_chain: { barista: 'chef', waiter: 'chef' } };
export function itemRoleFor(typeId, role) {
  const map = ITEM_ROLE_BY_TYPE[typeId];
  return (map && map[String(role || '').toLowerCase()]) || String(role || '').toLowerCase();
}
/* The list a type shows without settling from it: a roastery shows the cafe's items. */
export function displayCatalogFor(typeId) {
  const v = catalogVentureId(typeId);
  return v !== typeId && WIRED_CATALOG_VENTURE_IDS.includes(v) ? getCatalogData(v) : null;
}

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
export function catalogMonth(biz, rawRevenueLocal, localOf, ownerHoursPerWeek = 0, demandMult = 1, levers = {}, ctx = {}) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || typeof localOf !== 'function') return null;
  const lp = usd => Math.max(0.01, Number(localOf(usd)) || 0);
  const baseRev = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * lp(i.priceUsd2026), 0);
  if (!(baseRev > 0)) return null;
  const demandIndex = baseRev > 0 ? Math.max(0, rawRevenueLocal) / baseRev : 0;
  /* v553 ONE SELLING FUNCTION. This path used to settle from baselines and a demand index of its own.
     It now builds the same ledger the enterprise path settles and hands it to settleItemLedger, so a
     company's month is decided in one place. The staff's hours are the service cap, exactly as in the
     chain, and a missing role is the cap rather than a warning: nothing is served without it. */
  const items = c.items.map(i2 => ({
    /* v557 - PIASTRES. In 1997 money a coffee is 1.20 and its goods cost 0.55; rounding both to whole pounds made the
       price equal the cost and every item sold at a zero margin. Price and input keep the piastres. */
    id: i2.id, name: i2.label, price: Math.max(0.01, Math.round(lp(i2.priceUsd2026) * itemPriceMult(biz, i2.id) * 100) / 100),
    basePrice: Math.max(0.01, Math.round(lp(i2.priceUsd2026) * 100) / 100), input: Math.max(0.01, Math.round(lp(i2.unitCostUsd2026) * 100) / 100),
    load: Math.max(.01, Number(i2.prepMinutes) || 1), weight: Math.max(.01, Number(i2.baselineUnitsPerMonth) || 1),
    role: itemRoleFor(biz.typeId, i2.prepRole || 'staff'), cycle: 0, active: true, stock: 0, stockValue: 0, pending: null, wip: null, history: []
  }));
  const ledger = { version: 1, lastMonth: null, lastResult: null, items };
  const weightSum = items.reduce((a, x) => a + x.weight, 0) || 1;
  const load = items.reduce((a, x) => a + x.weight * x.load, 0) / weightSum;
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  const ownerMinutes = Math.max(0, Number(ownerHoursPerWeek) || 0) * WEEKS_PER_MONTH * 60;
  const frontage = biz.typeId !== 'software_studio';
  const shortages = [];
  let serviceUnits = Infinity;
  let bindLoad = 0, bindHours = 0;
  for (const role of [...new Set(items.map(i2 => i2.role))]) {
    const mine = items.filter(i2 => i2.role === role);
    const roleLoad = mine.reduce((a, x) => a + x.weight * x.load, 0) / Math.max(.01, mine.reduce((a, x) => a + x.weight, 0));
    /* v559 - A waiter carries the same cup a chef makes. Before this, a waiter on the payroll added wage and no hours,
       so the hire screen offered a role that could not serve a single item. Every frontage shop's floor staff count
       toward whichever role the catalogue says does the work. */
    const onFloor = w => { const r = String(w.role || '').toLowerCase(); return r === role || (frontage && (r === 'waiter' || r === 'server')); };
    const have = staff.filter(onFloor).length * STAFF_HOURS_PER_MONTH * 60 + ownerMinutes;
    const can = have / Math.max(.01, roleLoad);
    if (can < 1) shortages.push({ role, neededHours: Math.round(roleLoad), availableHours: Math.round(have / 60),
      line: `Nothing is served without a ${roleLabel(role)}: the staff have no hours for it. Hire one on the Team tab.` });
    if (can < serviceUnits) { serviceUnits = can; bindLoad = roleLoad; bindHours = have; }
  }
  /* v553 the same chain as the enterprise path: people past the door, the share who come in, what a
     visit buys, what the staff can serve. A venture with no frontage (a software studio) takes its
     first step from its own market instead, and marketing is what moves it. */
  const weightSum2 = items.reduce((a, x) => a + x.weight, 0) || 1;
  const priceRatio = items.reduce((a, x) => a + x.weight * (x.price / Math.max(1, x.basePrice)), 0) / weightSum2;
  const skill = staff.length ? staff.reduce((a, w) => a + (Number(w.skill) || 50), 0) / staff.length : 50;
  const marketing = staff.filter(w => ['marketing', 'sales'].includes(String(w.role || '').toLowerCase())).length;
  /* v554 — a studio's audience no longer depends only on its own takings. Weights x demandIndex meant a studio with
     a product and no marketing had revenue 0, so index 0, so audience 0, for ever: the zero-capacity trap in a new
     hat. The floor is the owner's: a studio with a product but no reputation still reaches three in ten of its
     catalogue base, and marketing moves the rest. The floor is on the audience, not on revenue, so a studio that
     sells nothing still earns nothing — it just is not invisible. */
  const reach = 0.3 + 0.7 * demandIndex;
  const audience = Math.round(weightSum2 * reach * (1 + .3 * marketing));
  const chain = frontage
    ? demandChain({ year: Number(ctx.year) || biz.foundedYear || 2026 }, biz, { quality: Math.max(0, Math.min(100, (Number(biz.repeatRate) || 0) * 100)), condition: Number(biz.premises?.conditionPct ?? 90), skill, priceRatio, serviceUnits, demandMult, footfallShare: levers.footfallShare || 0, ticketShare: levers.ticketShare || 0, conversionShare: levers.conversionShare || 0 })
    : { footfallDay: 0, visitsDay: audience / 30.4, conversion: 0, ticket: 1, unitsMonth: audience, serviceUnits, frontage: false, marketing };
  /* v559 - THE RUSH. A day's visits do not arrive evenly: the busiest hour carries about a fifth of them, and a team that
     serves N people an hour serves at most N divided by that share in a day. A shop whose door brings more turns them
     away at the counter - the queue is a figure on the card, never a silent cap - and one more pair of hands is what
     shortens it. PEAK_SHARE is an assumption, stated here and nowhere on a player's screen. */
  const PEAK_SHARE = 0.20;
  const staffOnService = bindHours / (STAFF_HOURS_PER_MONTH * 60);
  const minutesPerVisit = Math.max(0.01, bindLoad * (Number(chain.ticket) || 1));
  const teamVisitsHour = staffOnService * 60 / minutesPerVisit;
  const rushUnits = teamVisitsHour / PEAK_SHARE * (Number(chain.ticket) || 1) * 30.4;
  const doorUnits = Math.max(0, Math.round(chain.unitsMonth));
  const rushCapped = frontage && bindHours > 0 && rushUnits < doorUnits;
  const wantedUnits = frontage ? (rushCapped ? Math.max(0, Math.round(rushUnits)) : doorUnits) : audience;
  const settled = settleItemLedger(ledger, { month: 0, capacity: Math.max(0, serviceUnits * load), demand: wantedUnits, workforceFactor: 1, stocked: false });
  const outItems = settled.rows.map(r => {
    const it = items.find(x => x.id === r.id) || {};
    return { id: r.id, label: it.name, role: it.role === 'staff' ? null : it.role, price: Math.max(0.01, Math.round(Number(r.price) * 100) / 100), unitCost: Math.max(0.01, Math.round((Number(it.input) || 0) * 100) / 100),
      units: Math.round(r.units * 100) / 100, revenue: Math.round(r.revenue), cogs: Math.round(r.direct),
      priceMult: itemPriceMult(biz, r.id), bound: r.bound || 'people' };
  });
  const revenueExact = outItems.reduce((a, x) => a + x.revenue, 0);
  const cogsExact = outItems.reduce((a, x) => a + x.cogs, 0);
  const cogsDefault = c.items.reduce((a, i2) => a + i2.baselineUnitsPerMonth * demandIndex * lp(i2.unitCostUsd2026), 0);
  const best = outItems.reduce((b2, it) => (!b2 || it.revenue > b2.revenue ? it : b2), null);
  const lostUnits = settled.rows.reduce((a, r) => a + (r.lost || 0), 0);
  const limit = shortages.length ? 'staff' : (lostUnits > 0 ? (settled.rows.some(r => r.bound === 'staff') ? 'service' : 'stock') : 'people');
  const settledLimit = chainLimit({ staffFactor: 1, rows: settled.rows });
  /* v558 - WHAT THE STAFF COULD ACTUALLY MAKE. The rota's role average says 6,302 items, but the mix decides: seven
     espressos an hour and one cake are not the same minutes. When the month is bound by what the staff can make, the
     card says the number they really made and how many the door would have bought, instead of a capacity figure the
     month never reached. */
  const soldUnits = outItems.reduce((a, x) => a + (Number(x.units) || 0), 0);
  const servedUnits = settledLimit === 'service' ? Math.round(soldUnits) : Math.round(serviceUnits);
  return { revenue: Math.max(0, Math.round(revenueExact)), cogs: Math.round(cogsExact), cogsDelta: cogsExact - cogsDefault, demandIndex: Math.round(demandIndex * 1000) / 1000,
    items: outItems, bestSellerId: best && best.revenue > 0 ? best.id : null, capacity: shortages,
    chain: { ...chain, wantedUnits, unitsMonth: soldUnits, serviceUnits: servedUnits, lostUnits: Math.round(lostUnits), limit: settledLimit, frontage,
      itemsPerHour: load > 0 ? Math.round(60 / load) : null, mixMinutes: Math.round(load * 100) / 100,
      peakVisits: Math.round((Number(chain.visitsDay) || 0) * PEAK_SHARE), peakServed: Math.round(teamVisitsHour),
      staffOnService: Math.round(staffOnService * 100) / 100, rushUnits: Math.round(rushUnits), doorUnits,
      queueLost: rushCapped ? Math.max(0, doorUnits - wantedUnits) : 0 } };
}

/* v559 - WHAT ONE MORE PERSON IS WORTH. The hire screen used to say what a role was paid and nothing about what it
   bought, so a chef who could not pay for himself looked the same as one who could. These are the same three figures
   the month itself uses: the items one more head serves in the rush (or none, when the door is the limit), the items
   that would pay the wage at this shop's own contribution per item, and the month the two leave behind. */
const FLOOR_ROLES = ['waiter', 'server', 'chef', 'barista', 'cashier', 'staff', 'baker', 'cook'];
export function hireFigures(biz, role, wage) {
  const pl = biz?.lastPL, ch = pl?.chain;
  if (!ch || !ch.frontage || !(Number(ch.staffOnService) > 0) || !(Number(ch.rushUnits) > 0)) return null;
  const units = Number(ch.unitsMonth) || 0;
  const contribution = units > 0 ? (Number(pl.revenue) - Number(pl.goods)) / units : 0;
  const floorRole = FLOOR_ROLES.includes(String(role || '').toLowerCase());
  const adds = floorRole ? Math.max(0, Math.round(Math.min(ch.doorUnits, ch.rushUnits / ch.staffOnService * (ch.staffOnService + 1)) - Math.min(ch.doorUnits, ch.rushUnits))) : 0;
  const payItems = contribution > 0 && Number(wage) > 0 ? Math.ceil(Number(wage) / contribution) : null;
  return { adds, contribution: Math.round(contribution * 100) / 100, payItems, month: Math.round(adds * contribution - (Number(wage) || 0)), floorRole };
}

/* ---------------------------------------------------------------- *
   Step 3: the Products & services card. Reads the catalogue, the player's price moves and the last settled month.
   ---------------------------------------------------------------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
/* v477: a cafe sells food and drink, so its prices and unit costs use the consumer food and drink level; other catalogue ventures keep eraUsdCost.
   v558: a roastery sells food and drink too, and this list drifting from the settle's own list is what printed 0.71 EGP
   for a cup the month charged at 3.00. The list is kept for callers that ask the question, but the price itself now
   comes from catalogLocalPrice, the one function the month also reads. */
export const usesFoodDrinkLevel = typeId => typeId === 'cafe' || typeId === 'restaurant' || typeId === 'bakery' || typeId === 'roastery_chain';
const localPrice0 = (S, usd, typeId, biz = null) => Math.max(0.01, Number(biz ? catalogPriceLocal(S, biz, usd) : catalogLocalPrice(S, usd, typeId)) || 0);

/* Set one item's price in local money. Stored as a multiple of the default price so it tracks the currency and the era. */
export function setItemPrice(S, biz, itemId, priceLocal) {
  const c = getVentureCatalog(biz?.typeId);
  const item = c && c.items.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'No such product.' };
  const p = Number(priceLocal);
  if (!(p > 0)) return { ok: false, msg: 'Enter a price above zero.' };
  const price0 = localPrice0(S, item.priceUsd2026, biz.typeId, biz);
  const r = setItemPriceMult(biz, itemId, p / price0);
  if (!r.ok) return r;
  /* v558 - say the price the month will charge, to the piastre the ledger charges */
  const charged = Math.max(0.01, Math.round(price0 * r.mult * 100) / 100);
  const clamped = Math.abs(r.mult - p / price0) > 1e-9;
  return { ok: true, msg: clamped ? `${item.label} price limited to ${formatMoney(charged, S.country)} (half to double the usual price).` : `${item.label} now ${formatMoney(charged, S.country)}. Customers react from next month.` };
}

export function catalogCardHtml(S, biz, opts = {}) {
  const c = getVentureCatalog(biz?.typeId) || (opts.display ? displayCatalogFor(biz?.typeId) : null);
  if (!c) return '';
  /* Read-only when this type shows another venture's list: the month is not priced from it, so it offers no price. */
  const readOnly = opts.readOnly === true || !settlesFromCatalog(biz?.typeId);
  const last = biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL : null;
  const money = v => esc(formatMoney(Math.round(v * 100) / 100, S.country));
  /* unit prices and costs keep their piastres; totals print whole */
  const num2 = v => esc((Math.round(Number(v) * 100) / 100).toFixed(2));
  const rows = c.items.map(i => {
    const m = itemPriceMult(biz, i.id);
    /* v558 - THE PRICE PRINTED IS THE PRICE CHARGED, and the cost printed is the cost charged, to the piastre.
       settleItemLedger keeps the piastres (a coffee's goods cost 0.89 in 1997 Cairo, not 1), so the card keeps them
       too: rounding either side to the pound printed a margin the month does not run. Totals stay whole. */
    const price = Math.max(0.01, Math.round(localPrice0(S, i.priceUsd2026, biz.typeId, biz) * m * 100) / 100);
    const cost = Math.max(0.01, Math.round(localPrice0(S, i.unitCostUsd2026, biz.typeId, biz) * 100) / 100);
    const margin = price > 0 ? Math.round((price - cost) / price * 100) : 0;
    const sold = last ? last.items.find(x => x.id === i.id) : null;
    const best = last && last.bestSellerId === i.id;
    const priceStr = price.toFixed(2);
    return `<div class="prod-row${best ? ' prod-best' : ''}" data-item="${esc(i.id)}">
      <div class="prod-name"><strong>${esc(i.label)}</strong>${best ? '<span class="prod-tag">Best seller</span>' : ''}</div>
      <div class="prod-nums"><span>Cost <b>${num2(cost)}</b></span><span>Margin <b>${margin}%</b></span><span>Sold last month <b>${sold ? esc(sold.units >= 10 ? Math.round(sold.units).toLocaleString('en-US') : (Math.round(sold.units * 10) / 10).toString()) : 'none yet'}</b></span></div>
      ${readOnly ? '' : `<div class="prod-price"><label>Price<input type="number" inputmode="decimal" step="any" min="0" value="${esc(priceStr)}" data-catalog-price="${esc(i.id)}" aria-label="${esc(i.label)} price"></label><button class="btn btn-sm" data-action="biz-catalog-price" data-biz="${esc(biz.id)}" data-item="${esc(i.id)}">Set</button></div>`}
    </div>`;
  }).join('');
  const lines = last && Array.isArray(last.capacity) ? last.capacity.map(x => `<div class="biz-alert">${esc(biz.mode === 'part_time' && Number(last.profit) < 0 ? String(x.line).replace(/, so hire an? [^.]*\.$/, ', but this month is already losing money, so fix the month before you hire.') : x.line)}</div>`).join('') : '';
  const total = last ? `<p class="muted prod-total">Sales last month ${money(last.revenue)}, the sum of the items above. Profit before tax ${last.profit < 0 ? '-' : ''}${money(Math.abs(last.profit))} after all costs, goods included.</p>` : '<p class="muted prod-total">Sales by item appear after the first settled month.</p>';
  const ch = last && last.chain ? last.chain : null;
  /* v558 - THE DOOR, IN FIVE LINES THE PLAYER CAN MULTIPLY HIMSELF. Every step says where its number came from: the
     street it stands on, the share who come in, what a visit buys, what the staff can serve, and which of those stopped
     the month. A decision's share is named beside the step it moved, so a slice that bought people is visible as people. */
  const pctIn = Math.round((Number(ch?.conversion) || 0) * 100);
  const doorAdd = ch && ch.footfallShare ? Math.round((Number(ch.footfallDay) || 0) - (Number(ch.footfallBase) || 0)) : 0;
  const chainLines = ch ? `<div class="company-chain">${ch.frontage === false
    ? `<p>People who could use it: <strong>${Math.round(ch.wantedUnits || 0).toLocaleString('en-US')}</strong> a month</p>`
    : `<p>People past the door: <strong>${Math.round(ch.footfallDay || 0).toLocaleString('en-US')}</strong> a day</p>${doorAdd ? `<p>On the street: <strong>${Math.round(ch.footfallBase || 0).toLocaleString('en-US')}</strong> a day</p>` : ''}<p>Came in: <strong>${Math.round(ch.visitsDay || 0).toLocaleString('en-US')}</strong> a day, ${pctIn} in every 100 who passed</p>`}<p>Items in 10 visits: <strong>${Math.round((Number(ch.ticket) || 1) * 10)}</strong></p><p>Staff can serve: <strong>${Math.round(ch.serviceUnits || 0).toLocaleString('en-US')}</strong> items a month</p><p>Sold: <strong>${Math.round(ch.unitsMonth || 0).toLocaleString('en-US')}</strong> items</p>${ch.itemsPerHour ? `<p>Items an hour, one person: <strong>${ch.itemsPerHour}</strong></p>` : ''}${ch.peakVisits != null ? `<p>Busiest hour: <strong>${ch.peakVisits}</strong> people</p><p>Served in that hour: <strong>${ch.peakServed}</strong></p>` : ''}${ch.queueLost ? `<p>Lost to the queue: <strong>${Math.round(ch.queueLost).toLocaleString('en-US')}</strong> items</p>` : ''}${last && last.goodsShortfall && Number(last.goodsShortfall.needed) > 0 ? `<p>Goods the till could not cover: <strong>${Math.round(Number(last.goodsShortfall.needed) || 0).toLocaleString('en-US')}</strong></p>` : ''}${last && last.moveLostTrade ? `<p>Takings before the move: <strong>${Math.round(Number(last.revenueBeforeMove) || 0).toLocaleString('en-US')}</strong></p>` : ''}</div>` : '';
  /* v559 - A LEVER AND ITS NUMBER. The card printed a sentence about each slice; the rule is that no prose explains a
     number on a player's screen, so each row is the lever's name and the figure it moved, and a slice with no figure
     has no row. */
  const figs = last && Array.isArray(last.decisionFigures) ? last.decisionFigures : [];
  const decisionLines = figs.length
    ? `<div class="company-chain">${figs.map(f => `<p>${esc(f.lever)} <strong>${esc(f.value)}</strong></p>`).join('')}</div>` : '';
  return `<section class="prod-card"><h4>Products &amp; services</h4>${chainLines}${decisionLines}${lines}${rows}${total}</section>`;
}

/* ---------------------------------------------------------------- *
   One price system. Cafe and software studio used to carry the older three-item price list (biz.prices, Coffee / Tea /
   Sandwich and the product names), whose high and low prices multiplied revenue in the operations settlement. The
   catalogue replaces it. A saved business that had moved an old price keeps the move: it becomes the multiplier on the
   items it stood for (coffee and tea: the drinks, sandwich: the pastries; for software every old item stands for the
   whole studio, taken as their geometric mean), then the old list is put back to standard and flagged done.
   ---------------------------------------------------------------- */
export const DRINK_IDS = ['espresso', 'americano', 'cappuccino', 'latte', 'mocha'];
export const PASTRY_IDS = ['croissant', 'cake_slice'];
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

/* v556 - WHAT ONE ITEM SELLS FOR, the figure the card prints, so a district table can be priced at the shop's own
   ticket instead of a default. A live shop answers from its own catalogue (unit-weighted, so the items it actually
   sells carry the weight). A venture that has not launched yet answers from its catalogue at this country's prices. */
export function shopTicketLocal(S, bizOrTypeId) {
  const biz = bizOrTypeId && typeof bizOrTypeId === 'object' ? bizOrTypeId : null;
  const typeId = biz ? biz.typeId : (typeof bizOrTypeId === 'string' ? bizOrTypeId : null);
  const items = biz && Array.isArray(biz.catalog?.items) ? biz.catalog.items.filter(i => i && Number(i.price) > 0) : [];
  if (items.length) {
    const weighted = items.every(i => Number(i.baselineUnitsPerMonth) > 0);
    const w = i => weighted ? Number(i.baselineUnitsPerMonth) : 1;
    const sum = items.reduce((n, i) => n + Number(i.price) * w(i), 0);
    const den = items.reduce((n, i) => n + w(i), 0);
    if (sum > 0 && den > 0) return Math.round(sum / den);
  }
  /* A type with no catalogue of its own sells another venture's goods: a roastery sells the cafe's coffee. */
  const ALIAS = { roastery_chain: 'cafe' };
  const priceType = ALIAS[typeId] || typeId;
  const cat = priceType ? getVentureCatalog(priceType) : null;
  if (!cat || !Array.isArray(cat.items) || !cat.items.length) return 0;
  const rows = cat.items.filter(i => Number(i.priceUsd2026) > 0);
  const den = rows.reduce((n, i) => n + Math.max(1, Number(i.baselineUnitsPerMonth) || 1), 0);
  if (!den) return 0;
  /* The same conversion the card prices its items with: shelf goods at the exchange rate, food and drink at the price
     level, everything else at the cost level. */
  const localOf = usd => (priceType === 'retail' || priceType === 'retail_shop' || priceType === 'ecommerce')
    ? convertCurrency(usd, 'usa', S.country, S.year)
    : ((priceType === 'cafe' || priceType === 'restaurant' || priceType === 'bakery') ? eraUsdPrice(usd, S.country, S.year) : eraUsdCost(usd, S.country, S.year));
  const sum = rows.reduce((n, i) => n + localOf(i.priceUsd2026) * Math.max(1, Number(i.baselineUnitsPerMonth) || 1), 0);
  return Math.round(sum / den);
}
