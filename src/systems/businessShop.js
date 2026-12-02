/* ============================================================================
   The shop as a place: its look, its seats, and what is on its menu.
   ----------------------------------------------------------------------------
   One function owns each figure here:
   - the look, its fit-out price and its seats come from data/cafeShop.js through shopLook;
   - a menu line's price, cost and units come from catalogMonth (businessCatalog.js), the same call that settles the month;
   - a price move is stored by setItemPriceMult, the same multiplier the settlement reads.
   Nothing here recomputes a number the engine already owns.
   ========================================================================== */
import { walletMove, recordJournal } from '../core/schema.js';
import { formatMoney } from '../data/countries.js';
import { eraUsdCost } from '../data/economy.js';
import { CAFE_LOOKS, CAFE_MENU_EXTRAS, EXTRAS_BY_ID, SEAT_FITOUT_USD_2026, MAX_SEATS, SHOP_TURNS_PER_DAY, SHOP_DAYS, SHOP_WEB_COST_USD_2026, SHOP_WEB_LEAD_MONTHS, shopWebLive, customRoomLift, ROOM_CURVE } from '../data/cafeShop.js';
import { shopLook, seatCapUnits, menuPreview, setItemPriceMult, itemPriceMult, itemLocalPrices } from './businessCatalog.js';
import { staffRolesForType, roleWageLocal } from './businessStaff.js';

const f = (S, v) => formatMoney(Math.round(Number(v) || 0), S.country);

/* A one-off fit-out, paid from the wallet and added to what he has put into the business, so the value moves with it. */
function payFitOut(S, biz, amount, label) {
  const cost = Math.max(0, Math.round(Number(amount) || 0));
  if (cost > 0) {
    if ((Number(S.money?.cash) || 0) < cost) return { ok: false, msg: `A ${label} fit-out costs ${f(S, cost)}. You have ${f(S, S.money?.cash || 0)}.` };
    walletMove(S, -cost, `Fit-out: ${label}`, 'business');
    biz.capitalInvested = Math.round((Number(biz.capitalInvested) || 0) + cost);
    if (!biz.shop) biz.shop = {};
    biz.shop.fitOut = Math.round((Number(biz.shop.fitOut) || 0) + cost);
  }
  return { ok: true, cost };
}

export function shopLookCost(S, biz, lookId) {
  const look = CAFE_LOOKS.find(l => l.id === lookId);
  if (!look) return 0;
  return Math.max(0, Math.round(eraUsdCost(look.fitOutUsd2026, biz.country || S.country, S.year)));
}

export function chooseShopLook(S, biz, lookId) {
  const look = CAFE_LOOKS.find(l => l.id === lookId);
  if (!look) return { ok: false, msg: 'No such style.' };
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const current = shopLook(biz);
  if (current.id === look.id) return { ok: false, msg: `${look.label} is what the place has now.` };
  const cost = shopLookCost(S, biz, lookId);
  const paid = payFitOut(S, biz, cost, look.label);
  if (!paid.ok) return paid;
  if (!biz.shop) biz.shop = {};
  biz.shop.look = look.id;
  /* A preset replaces a room he fitted himself: one room, one plan, and the lift that goes with it. */
  biz.shop.customRoom = null;
  recordJournal(S, `${biz.name} was fitted out as ${look.label} for ${f(S, cost)}: ${look.seats} seats.`);
  return { ok: true, msg: `${look.label} fitted out for ${f(S, cost)}. ${shopLook(biz).seats} seats.` };
}

/* A room he fits himself: the seats he asks for, the money he puts in, and the lift that money buys on the same curve the
   three presets sit on. The money is the fit-out, charged once and counted into what he has put into the business. */
export function fitOwnRoom(S, biz, { seats, spend } = {}) {
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const n = Math.round(Number(seats) || 0);
  const cost = Math.max(0, Math.round(Number(spend) || 0));
  if (!(n > 0)) return { ok: false, msg: 'Give the room at least one seat.' };
  if (n > MAX_SEATS) return { ok: false, msg: `${MAX_SEATS} seats is as many as a room takes.` };
  /* The lift is keyed to money per seat exactly as the two presets are: the Café tables rate a seat is the low anchor,
     the Lounge rate a seat is the high one, whatever those cost in his money this year. A seat therefore costs at least
     the tables rate, which is what stops a room of 80 seats being had for nothing, and money above it buys the fittings. */
  const tables = CAFE_LOOKS.find(l => l.id === 'tables');
  const lounge = CAFE_LOOKS.find(l => l.id === 'lounge');
  const lowAt = Math.max(1, shopLookCost(S, biz, tables.id) / tables.seats);
  const highAt = Math.max(lowAt, shopLookCost(S, biz, lounge.id) / lounge.seats);
  const floor = Math.round(n * lowAt);
  if (cost < floor) return { ok: false, msg: `${n} seats need ${f(S, floor)} in the room, the same ${f(S, Math.round(lowAt))} a seat the Café tables take.` };
  if ((Number(S.money && S.money.cash) || 0) < cost) return { ok: false, msg: `Fitting this room costs ${f(S, cost)}. You have ${f(S, S.money && S.money.cash || 0)}.` };
  const lift = customRoomLift(n, cost, lowAt, highAt);
  if (cost > 0) walletMove(S, -cost, 'Fitting out the room', 'business');
  biz.capitalInvested = Math.round((Number(biz.capitalInvested) || 0) + cost);
  if (!biz.shop) biz.shop = {};
  biz.shop.fitOut = Math.round((Number(biz.shop.fitOut) || 0) + cost);
  biz.shop.customRoom = { seats: n, spendLocal: cost, priceMult: lift.priceMult, trafficMult: lift.trafficMult };
  biz.shop.look = null;
  biz.shop.extraSeats = 0;
  recordJournal(S, `${biz.name} was fitted out to his own plan for ${f(S, cost)}: ${n} seats, ${Math.round((lift.priceMult - 1) * 100)}% on the price and ${Math.round((lift.trafficMult - 1) * 100)}% more custom.`);
  return { ok: true, msg: `${n} seats fitted for ${f(S, cost)}: ${Math.round((lift.priceMult - 1) * 100)}% on the price, ${Math.round((lift.trafficMult - 1) * 100)}% more custom.` };
}

export function seatUpgradeCost(S, biz, seats = 1) {
  const n = Math.max(1, Math.round(Number(seats) || 1));
  return Math.max(0, Math.round(eraUsdCost(SEAT_FITOUT_USD_2026 * n, biz.country || S.country, S.year)));
}

export function addShopSeats(S, biz, seats = 1) {
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const look = shopLook(biz);
  if (look.seats >= MAX_SEATS) return { ok: false, msg: `${MAX_SEATS} seats is as many as the room takes.` };
  const n = Math.min(Math.max(1, Math.round(Number(seats) || 1)), MAX_SEATS - look.seats);
  const cost = seatUpgradeCost(S, biz, n);
  const paid = payFitOut(S, biz, cost, `${n} more seats`);
  if (!paid.ok) return paid;
  if (!biz.shop) biz.shop = {};
  biz.shop.extraSeats = Math.round(Number(biz.shop.extraSeats) || 0) + n;
  return { ok: true, msg: `${n} seat${n === 1 ? '' : 's'} added for ${f(S, cost)}. The room seats ${shopLook(biz).seats} now.` };
}

/* What the room can serve in a day, and whether the menu is asking for more than that. */
export function shopSeatLine(S, biz) {
  const look = shopLook(biz);
  const cap = seatCapUnits(biz);
  const preview = menuPreview(S, biz);
  const ask = preview ? preview.items.reduce((n, i) => n + i.units, 0) : 0;
  return {
    seats: look.seats,
    perDay: Math.round(cap / SHOP_DAYS),
    askPerDay: Math.round(ask / SHOP_DAYS),
    full: !!(preview && preview.full),
    capPerMonth: Math.round(cap)
  };
}

/* The menu as it stands: every line with its own price, cost, margin and last month's units. */
export function menuLines(S, biz) {
  const preview = menuPreview(S, biz);
  if (!preview) return [];
  const sold = new Map(((biz.lastPL && biz.lastPL.items) || []).map(i => [i.id, i]));
  return preview.items.map(i => {
    const last = sold.get(i.id);
    return {
      id: i.id,
      label: i.label,
      price: i.price,
      cost: i.unitCost,
      units: i.units,
      soldLast: last ? last.units : null,
      margin: Math.round((i.price - i.unitCost) * 100) / 100,
      revenue: i.revenue,
      /* The price it sold at last month, so a row labelled last month is last month's money and does not move when he
         types a new price today. */
      priceLast: last && Number.isFinite(Number(last.price)) ? Math.round(Number(last.price) * 100) / 100 : null,
      /* What this line sells for next month at its own price, and what it sold for last month at last month's price. Both
         figures are the ones the row prints, so the multiplication a player does on the screen is the one the screen did. */
      takings: Math.round(Math.round(i.units) * (Math.round(i.price * 100) / 100)),
      soldTakings: last && Number.isFinite(Number(last.units))
        ? Math.round(Math.round(Number(last.units)) * (Math.round((last.price ?? i.price) * 100) / 100))
        : null
    };
  });
}

/* Items he can still put on the menu. */
export function menuExtrasAvailable(S, biz) {
  const taken = new Set(biz.menuExtra || []);
  const hidden = new Set(biz.menuHidden || []);
  return CAFE_MENU_EXTRAS.filter(i => !taken.has(i.id) && !hidden.has(i.id));
}

export function addMenuItem(S, biz, id) {
  const item = EXTRAS_BY_ID[id];
  if (!item) return { ok: false, msg: 'No such item.' };
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  if (!Array.isArray(biz.menuExtra)) biz.menuExtra = [];
  if (biz.menuExtra.includes(id)) return { ok: false, msg: `${item.label} is on the menu.` };
  biz.menuExtra.push(id);
  if (Array.isArray(biz.menuHidden)) biz.menuHidden = biz.menuHidden.filter(x => x !== id);
  return { ok: true, msg: `${item.label} added to the menu.` };
}

/* His own item: a name, a price and a cost he typed. It sells like any other line from the next month on. */
export function addCustomMenuItem(S, biz, { name, price, cost } = {}) {
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const label = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const p = Math.round((Number(price) || 0) * 100) / 100;
  const c = Math.round((Number(cost) || 0) * 100) / 100;
  if (!label) return { ok: false, msg: 'Give the item a name.' };
  if (!(p > 0)) return { ok: false, msg: 'Set a price above zero.' };
  if (c < 0) return { ok: false, msg: 'A cost to make cannot be below zero.' };
  if (c >= p) return { ok: false, msg: `A cost of ${f(S, c)} on a price of ${f(S, p)} loses money on every one. Raise the price or lower the cost.` };
  if (!Array.isArray(biz.menuCustom)) biz.menuCustom = [];
  if (biz.menuCustom.some(i => String(i.label || '').toLowerCase() === label.toLowerCase())) return { ok: false, msg: `${label} is on the menu.` };
  const id = `custom_${biz.menuCustom.length + 1}_${Date.now().toString(36).slice(-4)}`;
  biz.menuCustom.push({ id, label, price: p, cost: c, units: 60 });
  return { ok: true, msg: `${label} on the menu at ${f(S, p)}, ${f(S, c)} to make.` };
}

export function removeMenuItem(S, biz, id) {
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const line = menuLines(S, biz).find(l => l.id === id);
  if (!line) return { ok: false, msg: 'That item is not on the menu.' };
  if (menuLines(S, biz).length <= 1) return { ok: false, msg: 'A menu needs at least one item.' };
  if (!Array.isArray(biz.menuHidden)) biz.menuHidden = [];
  if (!biz.menuHidden.includes(id)) biz.menuHidden.push(id);
  return { ok: true, msg: `${line.label} taken off the menu.` };
}

/* One price step on one line, stored as the multiplier the settlement reads. */
export function stepMenuPrice(S, biz, id, dir) {
  const line = menuLines(S, biz).find(l => l.id === id);
  if (!line) return { ok: false, msg: 'That item is not on the menu.' };
  const m = itemPriceMult(biz, id);
  const next = dir === 'up' ? m * 1.1 : m / 1.1;
  const r = setItemPriceMult(biz, id, next);
  if (!r.ok) return r;
  const after = menuLines(S, biz).find(l => l.id === id);
  return { ok: true, msg: `${after ? after.label : line.label}: ${(Math.round(after.price * 100) / 100).toFixed(2)} now.` };
}

/* The whole menu's takings at the prices on it now, and what last month actually took. */
export function menuTotals(S, biz) {
  const lines = menuLines(S, biz);
  const last = biz.lastPL && typeof biz.lastPL.revenue === 'number' ? biz.lastPL.revenue : null;
  /* The menu total is the sum of the lines as printed: the same rounded price times the same rounded units, added up.
     A player who adds the column gets the total on the screen, to the pound. */
  const next = lines.length ? lines.reduce((n, l) => n + l.takings, 0) : null;
  return { next, last, full: lines.some(l => l.full) };
}

/* The settled month against the menu: the menu lines add up to a figure, the takings line is another, and the
   difference is named so nothing on the screen is unexplained. Staff effects, a hygiene penalty, a royalty and a
   reinvest boost all move takings without moving a menu line, because a line is the base menu at its own price. */
export function menuReconciliation(S, biz, lines = null) {
  const pl = biz && biz.lastPL;
  if (!pl || !Array.isArray(pl.items) || !pl.items.length) return null;
  /* The menu lines row is the sum of the printed last-month lines: each line's own sold count times the price it sold at
     last month. A player adding the column gets this figure, and the takings line is the settled figure, so the rows and
     the difference between them trace every pound. It does not move when he changes a price today. */
  const printed = lines || menuLines(S, biz);
  const menuLast = printed.reduce((n, l) => n + (l.soldTakings === null ? 0 : l.soldTakings), 0);
  const takings = Math.round(Number(pl.revenue) || 0);
  const offMenu = takings - menuLast;
  const causes = [];
  if (Array.isArray(pl.monthEffectNotes) && pl.monthEffectNotes.length) causes.push('staff');
  if (Array.isArray(pl.safetyNotes) && pl.safetyNotes.length) causes.push('hygiene');
  if (Number(pl.franchise) > 0) causes.push('royalties');
  return { menuLast, offMenu, takings, sub: causes.length ? causes.join(' and ') : 'the month' };
}

/* ---------------------------------------------------------------- the website and online ordering */
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* Where the website stands, what building it costs, and what one delivery costs. The per-order delivery figure is the
   menu's own (catalogMonth returns it), so the number on the screen is the number the settlement charges. */
export function shopWebState(S, biz) {
  const w = (biz.shop && biz.shop.web) || null;
  const live = shopWebLive(biz, { year: S.year, month: S.month });
  const cost = Math.max(0, Math.round(eraUsdCost(SHOP_WEB_COST_USD_2026, biz.country || S.country, S.year)));
  let word = 'Not built';
  if (live) word = 'Live';
  else if (w && w.liveFrom) word = `Live in ${MONTH_NAMES[(w.liveFrom.month - 1) % 12]} ${w.liveFrom.year}`;
  return { built: !!(w && w.liveFrom), live, cost, word, liveFrom: (w && w.liveFrom) || null };
}

/* The one screen: what it costs to build, what it brings in, what the courier takes, and what is left. */
export function shopWebPanel(S, biz) {
  const st = shopWebState(S, biz);
  const pl = biz.lastPL || null;
  /* Live: the figures are the settled month's own, read from the P&L the books read. Not built: what the same menu
     would add at the demand the shop has now, which is a promise at today's trade and says so. */
  const settled = !!(st.live && pl && pl.webLive);
  const preview = settled ? null : menuPreview(S, biz, true);
  const web = settled
    ? { orders: Number(pl.webOrders) || 0, revenue: Number(pl.webRevenue) || 0, delivery: Number(pl.webDelivery) || 0, deliveryEach: 0 }
    : ((preview && preview.web) || { orders: 0, revenue: 0, delivery: 0, deliveryEach: 0 });
  return { ...st, settled, orders: web.orders, adds: web.revenue, deliveryMonth: web.delivery, deliveryEach: web.deliveryEach, makes: web.revenue - web.delivery };
}

export function buildShopWeb(S, biz) {
  if (biz.dead) return { ok: false, msg: 'This business is closed.' };
  const st = shopWebState(S, biz);
  if (st.built) return { ok: false, msg: 'The website is already built.' };
  const cost = st.cost;
  if ((Number(S.money && S.money.cash) || 0) < cost) return { ok: false, msg: `A website and online ordering costs ${f(S, cost)}. You have ${f(S, S.money && S.money.cash || 0)}.` };
  if (cost > 0) walletMove(S, -cost, 'Website and online ordering', 'business');
  biz.capitalInvested = Math.round((Number(biz.capitalInvested) || 0) + cost);
  const month = S.month + SHOP_WEB_LEAD_MONTHS;
  const liveFrom = { year: S.year + Math.floor((month - 1) / 12), month: ((month - 1) % 12) + 1 };
  if (!biz.shop) biz.shop = {};
  biz.shop.web = { liveFrom, builtYear: S.year, builtMonth: S.month, cost };
  recordJournal(S, `${biz.name} paid ${f(S, cost)} for a website and online ordering, taking orders from ${MONTH_NAMES[liveFrom.month - 1]} ${liveFrom.year}.`);
  return { ok: true, msg: `Website built for ${f(S, cost)}. It takes orders from ${MONTH_NAMES[liveFrom.month - 1]} ${liveFrom.year}.` };
}

export function closeShopWeb(S, biz) {
  if (!biz.shop || !biz.shop.web) return { ok: false, msg: 'There is no website to take down.' };
  biz.shop.web = null;
  recordJournal(S, `${biz.name} took its website and online ordering down.`);
  return { ok: true, msg: 'Online ordering is off. The room serves walk-ins only again.' };
}


/* ---------------------------------------------------------------- the manager and his wage budget */
/* What the roster costs him a month, in the book's own currency. */
export function staffWageBill(S, biz) {
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  return Math.round(staff.reduce((n, e) => n + (Number(e.wageLocal) || 0), 0));
}

/* His budget: what he may spend on the roster each month. Default is the bill he inherits, with a little room. */
export function managerBudget(S, biz) {
  const set = Math.round(Number(biz.managerBudget) || 0);
  if (set > 0) return set;
  /* The default is a budget he can do his job on from the first month: the bill he inherits plus one more person at the
     dearest role the shop hires, rounded up to the next hundred. A player who wants it tighter cuts it himself. */
  const bill = staffWageBill(S, biz);
  const roles = staffRolesForType(biz.typeId).filter(r => String(r).toLowerCase() !== 'manager');
  const wages = roles.map(r => { try { return Math.round(roleWageLocal(S, r, biz.country || S.country, biz)); } catch { return 0; } }).filter(w => w > 0);
  const topRole = wages.length ? Math.max(...wages) : 0;
  const floor = bill + topRole;
  return Math.max(0, Math.ceil(Math.max(floor, bill * 1.15) / 100) * 100);
}

/* One word on whether the shop is staffed, short, or paying more than its budget. */
/* The word comes from the same month as the sentence beside it: the month he ran stored its own state. */
export function managerRosterState(S, biz) {
  const r = biz.managerReport;
  if (r && r.state) return { word: r.state, good: !!r.stateGood };
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  if (!staff.length) return { word: 'Nobody on the roster', good: false };
  return { word: 'Not run yet', good: true };
}

/* What the screen shows for the budget and the spend: the month he ran, when there is one. */
export function managerBudgetShown(S, biz) {
  const r = biz.managerReport;
  if (r && Number.isFinite(Number(r.budget))) return { budget: Math.round(Number(r.budget)), spent: Math.round(Number(r.spent) || 0), settled: true };
  return { budget: managerBudget(S, biz), spent: staffWageBill(S, biz), settled: false };
}

export function setManagerBudget(S, biz, amount) {
  if (!biz.manager) return { ok: false, msg: 'There is no manager to budget for.' };
  const v = Math.max(0, Math.round(Number(amount) || 0));
  biz.managerBudget = v;
  return { ok: true, msg: `His wage budget is ${f(S, v)} a month.` };
}

export function stepManagerBudget(S, biz, dir) {
  const now = managerBudget(S, biz);
  const next = Math.max(0, Math.round((dir === 'down' ? now / 1.1 : now * 1.1) / 10) * 10);
  return setManagerBudget(S, biz, next);
}

/* One line a month: what he did with the roster and what the budget allowed. */
export function managerReportLine(S, biz) {
  const r = biz.managerReport;
  if (!r) return biz.manager ? 'He has not run a month yet.' : 'Nobody runs the shifts.';
  return r.line;
}

/* What an item that is not on the menu yet would cost and sell for, from the catalogue's own conversion. */
export function shopItemPrice(S, biz, item) {
  return itemLocalPrices(S, biz, item) || { price: 0, cost: 0 };
}

export { CAFE_LOOKS, shopLook, seatCapUnits, SHOP_TURNS_PER_DAY };
