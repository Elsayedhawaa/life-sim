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

import { equipmentQuote, tickEquipment } from './companyEquipment.js';
import { departmentsForLevel, tillsForLevel, levelForArea } from '../data/supermarket.js';

export const GEAR_KINDS = {
  machine: { label: 'Chillers and freezers', short: 'chillers' },
  computer: { label: 'Tills', short: 'tills' },
  tools: { label: 'Counter tools', short: 'tools' },
  fitout: { label: 'Fit-out', short: 'fit-out' }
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

/* Seed the ledger when the player takes the floor to run. Prices come through equipmentQuote on the country's own mid
   wage, the base the rest of the equipment model uses, so the numbers are the game's, not a new table. */
export function seedSupermarketGear(S, biz, base) {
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
      const q = equipmentQuote(base, type, 'standard', perLot);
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
export function gearWorking(biz) {
  const lots = biz?.equipment?.lots || [];
  const need = biz?.gearNeeded || {};
  const rows = Object.keys(need).map(type => {
    const mine = lots.filter(l => l.type === type);
    const working = mine.filter(l => !l.failed && !l.repairDue);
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
  const q = equipmentQuote(Number(biz.gearBase) || 0, lot.type, tierId, lot.quantity);
  if (!q) return { ok: false, msg: 'Choose a listed tier: refurbished, standard or durable.' };
  const res = pay(q.cost, `New ${(GEAR_KINDS[lot.type] || {}).label || lot.type} at ${biz.name}`);
  if (!res.ok) return res;
  lot.replacement = { ...q, due: S.year * 12 + S.month + 2 };
  return { ok: true, msg: `Replacement ordered for ${q.cost}. It arrives in two months; until then the old lot stays as it is.`, cost: q.cost, due: lot.replacement.due };
}

/* What each tier would cost to replace one lot, for the card. */
export function replaceQuotes(biz, lot) {
  return ['used', 'standard', 'premium'].map(tierId => {
    const q = equipmentQuote(Number(biz.gearBase) || 0, lot.type, tierId, lot.quantity);
    return q ? { tierId, name: tierId === 'used' ? 'Refurbished' : tierId === 'premium' ? 'Durable' : 'Standard', cost: q.cost } : null;
  }).filter(Boolean);
}

/* Repair one lot at 15% of what a new one costs, the same rate the equipment model charges everywhere else. */
export function repairGearLot(S, biz, lotId, pay) {
  const lot = (biz?.equipment?.lots || []).find(l => l.id === lotId);
  if (!lot) return { ok: false, msg: 'That gear is not on this floor.' };
  if (!lot.failed && !lot.repairDue && (Number(lot.condition) || 0) >= 85) return { ok: false, msg: `The ${(GEAR_KINDS[lot.type] || {}).short || lot.type} are at ${Math.round(lot.condition)}% and do not need service. Service is for gear under 85% or a lot that has failed.` };
  const q = equipmentQuote(Number(biz.gearBase) || 0, lot.type, 'standard', lot.quantity);
  const cost = Math.max(1, Math.round((q ? q.cost : 0) * 0.15));
  const res = pay(cost, `Service, ${(GEAR_KINDS[lot.type] || {}).label || lot.type} at ${biz.name}`);
  if (!res.ok) return res;
  lot.failed = true;
  lot.repairDue = S.year * 12 + S.month + 1;
  lot.repairPaid = cost;
  return { ok: true, msg: `Service paid, ${cost}. The lot is offline this month and comes back at 85% or better.`, cost };
}
