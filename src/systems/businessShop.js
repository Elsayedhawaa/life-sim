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
import { CAFE_LOOKS, CAFE_MENU_EXTRAS, EXTRAS_BY_ID, SEAT_FITOUT_USD_2026, MAX_SEATS, SHOP_TURNS_PER_DAY, SHOP_DAYS } from '../data/cafeShop.js';
import { shopLook, seatCapUnits, menuPreview, setItemPriceMult, itemPriceMult, itemLocalPrices } from './businessCatalog.js';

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
  recordJournal(S, `${biz.name} was fitted out as ${look.label} for ${f(S, cost)}: ${look.seats} seats.`);
  return { ok: true, msg: `${look.label} fitted out for ${f(S, cost)}. ${shopLook(biz).seats} seats.` };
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
      /* What this line sells for next month at its own price. Both figures are the ones the row prints, so the
         multiplication a player does on the screen is the multiplication the screen did. */
      takings: Math.round(Math.round(i.units) * (Math.round(i.price * 100) / 100))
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
export function menuReconciliation(S, biz) {
  const pl = biz && biz.lastPL;
  if (!pl || !Array.isArray(pl.items) || !pl.items.length) return null;
  const menuLast = pl.items.reduce((n, i) => n + (Number(i.revenue) || 0), 0);
  const takings = Math.round(Number(pl.revenue) || 0);
  const offMenu = takings - menuLast;
  const causes = [];
  if (Array.isArray(pl.monthEffectNotes) && pl.monthEffectNotes.length) causes.push('staff');
  if (Array.isArray(pl.safetyNotes) && pl.safetyNotes.length) causes.push('hygiene');
  if (Number(pl.franchise) > 0) causes.push('royalties');
  return { menuLast, offMenu, takings, sub: causes.length ? causes.join(' and ') : 'the month' };
}

/* What an item that is not on the menu yet would cost and sell for, from the catalogue's own conversion. */
export function shopItemPrice(S, biz, item) {
  return itemLocalPrices(S, biz, item) || { price: 0, cost: 0 };
}

export { CAFE_LOOKS, shopLook, seatCapUnits, SHOP_TURNS_PER_DAY };
