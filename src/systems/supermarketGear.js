/* v498 SUPERMARKET GEAR — the equipment a floor trades with, and what wear does to it.
   ----------------------------------------------------------------------------
   This is the game's own equipment model (companyEquipment.js), pointed at a supermarket floor: the same lots, the same
   condition, life, failure draw, repair at 15% of a new lot, and the same resale rule. Nothing here invents a market
   price: the file that owns equipment says in its own header that it is a game asset model, not market quotes, and the
   card prints that.

   What the kinds are, on a floor:
   - chillers: the refrigerated cases and freezers, one lot per fresh department (dairy, frozen, butchery, bakery)
   - tills: one POS per till
   - tools: the butchery and bakery counters' kit
   - fitout: shelving, lighting and the shop's own fit-out

   A failed or offline lot stops the part of the floor it serves: the trading share is multiplied by the working share of
   each kind, so a failed chiller lot shuts its departments in the money, not just on a label. */

import { equipmentQuote, tickEquipment, ASSET_TIERS } from './companyEquipment.js';
import { sourcedGearPrice, UNSOURCED_GEAR } from '../data/supermarketGearPrices.js';
import { wageFactor } from '../data/economy.js';
import { formatMoney, missingCountry } from '../data/countries.js';
import { departmentsForLevel, tillsForLevel, levelForArea } from '../data/supermarket.js';

export const GEAR_KINDS = {
  machine: { label: 'Chillers and freezers', short: 'chillers', reason: 'a chiller that is down shuts the fresh counters that need it' },
  computer: { label: 'Tills', short: 'tills', reason: 'a till that is down shuts its own checkout' },
  tools: { label: 'Counter tools', short: 'tools', reason: 'counter kit that is down shuts the butchery and bakery counters' },
  fitout: { label: 'Fit-out', short: 'fit-out', reason: 'the fit-out being down shuts the shelving and lights the floor sells from' }
};

const FRESH = ['dairy', 'frozen', 'butchery', 'bakery'];

/* What a floor of this size needs, counted from the same data the rota comes from. */
export function gearNeeded(level, floorSqm) {
  const fresh = departmentsForLevel(level).filter(d => FRESH.includes(d.id)).length;
  return {
    machine: Math.max(1, fresh),
    computer: Math.max(1, tillsForLevel(level, floorSqm)),
    tools: Math.max(1, departmentsForLevel(level).filter(d => ['butchery', 'bakery'].includes(d.id)).length),
    fitout: 1
  };
}

/* v521 - ONE price for a piece of floor gear. Where Egypt has a dated posting for the kind (chillers, tills) the unit price is
   that posting in 2026 money, moved to the year played on the wage index the rest of the game's stored money uses, and the
   tier steps (refurbished, standard, durable) are the game's. Where it has none, the game's own estimate stays, priced
   off the stored base, and the quote says so. The card, the order and the service bill all call this. */
export function gearQuote(S, biz, type, tierId, quantity) {
  const country = biz?.country || S?.country || missingCountry();
  const base = Number(biz?.gearBase) || 0;
  const q = equipmentQuote(base, type, tierId, quantity);
  if (!q) return null;
  const sp = sourcedGearPrice(type, country);
  if (!sp) return { ...q, sourced: false, note: UNSOURCED_GEAR[type] || 'No dated price found for this kind: this is an estimate, not a quote.' };
  const f = (wageFactor(country, Number(S?.year) || 2026) || 1) / (wageFactor(country, 2026) || 1);
  const tier = ASSET_TIERS[tierId] || ASSET_TIERS.standard;
  const unit = Math.round(sp.perUnit2026 * f * tier.price);
  return { ...q, cost: unit * q.quantity, sourced: true, source: sp };
}

/* Seed the ledger when the player takes the floor to run. Prices come through equipmentQuote on the country's own mid
   wage, the base the rest of the equipment model uses, so the numbers are the game's, not a new table. */
export function seedSupermarketGear(S, biz, base) {
  if (!(Number(biz.gearBase) > 0)) biz.gearBase = base;
  const level = Number(biz.level) || levelForArea(biz.floorSqm);
  const need = gearNeeded(level, biz.floorSqm);
  const now = S.year * 12 + S.month;
  const lots = [];
  let serial = 0;
  for (const [type, quantity] of Object.entries(need)) {
    if (!(quantity > 0)) continue;
    /* Chillers and tills are one lot each, not one lot of four: a single failure then takes out one case or one till, so
       the floor loses a quarter of that kind rather than all of it. Tools and fit-out are one lot apiece. */
    const split = type === 'machine' || type === 'computer' ? quantity : 1;
    const perLot = split > 0 ? Math.max(1, Math.round(quantity / split)) : quantity;
    for (let i = 0; i < split; i++) {
      const q = gearQuote(S, biz, type, 'standard', perLot);
      if (!q) continue;
      lots.push({ ...q, id: 'gear_' + (++serial), type, bookValue: q.cost, age: 0, bought: now - 1, condition: 100 });
    }
  }
  biz.gearNeeded = need;
  biz.equipment = { version: 1, lastMonth: now, serial, lots };
  return biz.equipment;
}

/* One month of wear, through the game's own equipment tick. */
export function tickSupermarketGear(biz, month) {
  if (!biz?.equipment) return null;
  return tickEquipment(biz, month);
}

/* How much of the floor the working gear can serve, kind by kind. A kind with nothing working shuts that part. */
export function gearWorking(biz, upTo = null) {
  const lots = biz?.equipment?.lots || [];
  const need = biz?.gearNeeded || {};
  const rows = Object.keys(need).map(type => {
    const mine = lots.filter(l => l.type === type);
    /* upTo: the month about to be settled. The tick restores a serviced lot, and lands a replacement, before it settles, so
       those lots are working for that month. Without it the lots are read as they stand. */
    const working = mine.filter(l => (!l.failed && !l.repairDue) || (upTo != null && ((l.repairDue && l.repairDue <= upTo) || (l.replacement && l.replacement.due <= upTo))));
    const units = working.reduce((n, l) => n + l.quantity, 0);
    const worst = mine.length ? Math.min(...mine.map(l => Number(l.condition) || 0)) : 0;
    return { type, label: (GEAR_KINDS[type] || {}).label || type, short: (GEAR_KINDS[type] || {}).short || type, needed: need[type], working: units, total: mine.reduce((n, l) => n + l.quantity, 0), condition: Math.round(worst), lots: mine };
  });
  const factor = rows.length ? Math.min(1, ...rows.map(r => (r.needed ? r.working / r.needed : 1))) : 1;
  return { rows, factor };
}

/* One line for the card face: each kind with what is working, and nothing else. */
export function gearLine(biz) {
  const g = gearWorking(biz);
  if (!g.rows.length) return '';
  return g.rows.map(r => `${r.short} ${r.working} of ${r.needed}`).join(' · ');
}

/* Replace one lot with a new one on the company equipment card's own three tiers, paid from the same cash, arriving in
   two months. The old lot keeps working (or stays down) until the new one lands, exactly as the company card does it. */
export function replaceGearLot(S, biz, lotId, tierId, pay) {
  const lot = (biz?.equipment?.lots || []).find(l => l.id === lotId);
  if (!lot) return { ok: false, msg: 'That gear is not on this floor.' };
  if (lot.replacement) return { ok: false, msg: 'A replacement for this lot is already on order.' };
  const q = gearQuote(S, biz, lot.type, tierId, lot.quantity);
  if (!q) return { ok: false, msg: 'Choose a listed tier: refurbished, standard or durable.' };
  const res = pay(q.cost, `New ${(GEAR_KINDS[lot.type] || {}).label || lot.type} at ${biz.name}`);
  if (!res.ok) return res;
  lot.replacement = { ...q, due: S.year * 12 + S.month + 2 };
  return { ok: true, msg: `Replacement ordered for ${formatMoney(q.cost, biz.country || S.country)}. It arrives in ${monthLabel(lot.replacement.due)}, two months out; until then the old lot stays as it is.`, cost: q.cost, due: lot.replacement.due };
}

/* What each tier would cost to replace one lot, for the card. */
export function replaceQuotes(biz, lot, S) {
  return ['used', 'standard', 'premium'].map(tierId => {
    const q = gearQuote(S, biz, lot.type, tierId, lot.quantity);
    return q ? { tierId, name: tierId === 'used' ? 'Refurbished' : tierId === 'premium' ? 'Durable' : 'Standard', cost: q.cost, sourced: q.sourced, source: q.source || null, note: q.note || '' } : null;
  }).filter(Boolean);
}

export const SERVICE_SHARE = 0.15;
/* the bill for servicing a lot: the card prints it and repairGearLot charges it */
export function serviceCost(S, biz, lot) {
  const q = gearQuote(S, biz, lot.type, 'standard', lot.quantity);
  return Math.max(1, Math.round((q ? q.cost : 0) * SERVICE_SHARE));
}
const MONTH_SHORT = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/* a month number (year*12+month) in player words, for the month a lot comes back or a replacement lands */
export function monthLabel(due) {
  const y = Math.floor((Number(due) - 1) / 12), m = ((Number(due) - 1) % 12) + 1;
  return `${MONTH_SHORT[m - 1] || ''} ${y}`.trim();
}

/* v523 - SERVICE TAKES THE LOT OFF THE FLOOR FOR A MONTH. Servicing a lot that is still working used to be free: it came
   back before the next month was counted, so wear could be reset for the price of the bill alone and the wear system
   cost nothing. Now a working lot is out for the month that is counted next and back the month after, so the service
   bill is not the whole price and the card says the rest before the click. A lot that has already failed is down
   anyway: servicing it brings it back when the next month turns, so a failure costs one month, not two. */
export function repairGearLot(S, biz, lotId, pay) {
  const lot = (biz?.equipment?.lots || []).find(l => l.id === lotId);
  if (!lot) return { ok: false, msg: 'That gear is not on this floor.' };
  const short = (GEAR_KINDS[lot.type] || {}).short || lot.type;
  if (lot.repairDue) return { ok: false, msg: `The ${short} are already in for service, paid for and waiting their month.` };
  const worn = !lot.failed;
  if (worn && (Number(lot.condition) || 0) >= 85) return { ok: false, msg: `The ${short} are at ${Math.round(lot.condition)}% and do not need service. Service is for gear under 85% or a lot that has failed.` };
  const cost = serviceCost(S, biz, lot);
  const res = pay(cost, `Service, ${(GEAR_KINDS[lot.type] || {}).label || lot.type} at ${biz.name}`);
  if (!res.ok) return res;
  lot.failed = true;
  lot.repairDue = S.year * 12 + S.month + (worn ? 2 : 1);
  lot.repairPaid = cost;
  return {
    ok: true, cost, downMonth: worn, backMonth: monthLabel(lot.repairDue),
    msg: worn
      ? `Service paid, ${formatMoney(cost, biz.country || S.country)}. The ${short} are out for next month and back at 85% or better the month after.`
      : `Service paid, ${formatMoney(cost, biz.country || S.country)}. The ${short} are back at 85% or better when the next month turns.`
  };
}

/* v523 - the working share the floor would be left with if this lot went in for service: the same kind shares, with that
   lot's units taken off its own kind. A lot that is already down changes nothing, because it is counted out already. */
export function gearFactorAfterService(biz, lot, upTo = null) {
  const g = gearWorking(biz, upTo);
  const down = !lot || lot.failed || lot.repairDue;
  const rows = g.rows.map(r => (r.type === (lot || {}).type && !down ? { ...r, working: Math.max(0, r.working - (Number(lot.quantity) || 0)) } : r));
  return Math.min(1, ...rows.map(r => (r.needed ? r.working / r.needed : 1)));
}

/* v522 - every kind that is short, each with its own share and its own reason, and the floor's one overall share. The
   settlement multiplies takings by the smallest working share across the kinds, so that is the figure stated once. */
export function gearShortKinds(biz, upTo = null) {
  const g = gearWorking(biz, upTo);
  const kinds = g.rows.filter(r => r.needed && r.working < r.needed).map(r => ({
    type: r.type, label: r.label, short: r.short, working: r.working, needed: r.needed,
    sharePct: Math.round((r.working / r.needed) * 100),
    reason: (GEAR_KINDS[r.type] || {}).reason || 'part of the floor is shut',
    inService: r.lots.some(l => l.repairDue), onOrder: r.lots.some(l => l.replacement), lotsDown: r.lots.filter(l => l.failed || l.repairDue).length
  }));
  return { kinds, factor: g.factor, overallPct: Math.round(g.factor * 100) };
}
