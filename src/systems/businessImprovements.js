import { walletMove, recordJournal } from '../core/schema.js';
import { convertCurrency } from '../data/economy.js';

export const BUSINESS_IMPROVEMENTS = {
  catalog: { label: 'Sell more', fraction: .5, desc: '+8% how much you can sell, +4% running costs' },
  equipment: { label: 'Upgrade equipment', fraction: .35, desc: '−3% other running costs' },
  rebrand: { label: 'Refresh brand', fraction: .2, desc: '+3 points repeat customers' }
};

/* Weak19-A: the quote base is the shop's trading month, never a zero or
   negative field. A month with no takings used to price every upgrade at
   nothing (and a negative monthlyRev paid the player to upgrade). The
   last settled month is the floor, so a quiet month cannot make the
   same upgrade free. */
export function tradingBase(biz) {
  return Math.max(0, Number(biz?.monthlyRev) || 0, Number(biz?.lastPL?.revenue) || 0);
}
export function improvementQuote(biz, id) {
  return Math.round(tradingBase(biz) * (BUSINESS_IMPROVEMENTS[id]?.fraction || 0));
}

/* Weak19-A: the levels are a standing lever the settled month reads.
   Writing monthlyRev/monthlyCost alone was dead money on a catalogue
   shop (its month overwrites both fields) and for equipment on every
   type measured: cafe/salon/bakery/gym/bookstore/fruit stall settled
   exactly the same takings after a 37,110-206,250 upgrade. The month
   reads these shares instead: catalogue shops get the demand share on
   the door, every shop gets the running-cost share on its other costs.
   Legacy shops keep the monthlyRev write below, which their month does
   read, so they are not given the demand share twice. */
export function improvementLevers(biz) {
  const level = id => Math.max(0, Math.min(3, Number(biz?.improvements?.[id]?.level) || 0));
  return {
    demandShare: .08 * level('catalog'),
    costShare: .04 * level('catalog') - .03 * level('equipment')
  };
}

export function improveBusiness(S, biz, id) {
  const def = BUSINESS_IMPROVEMENTS[id];
  if (!biz || !def || biz.dead) return { ok: false, msg: 'Business unavailable.' };
  biz.improvements ||= {};
  const prev = biz.improvements[id] || {};
  if (prev.year === S.year) return { ok: false, msg: 'Available again next year.' };
  if ((prev.level || 0) >= 3) return { ok: false, msg: 'All three upgrades completed.' };
  const cost = improvementQuote(biz, id);
  if (!(cost > 0)) return { ok: false, msg: 'Trade for a month first. The price is set from a month of takings.' };
  const charge = Math.round(convertCurrency(cost, biz.figuresCurrency || biz.country || S.country, S.country, S.year));
  if (S.money.cash < charge) return { ok: false, msg: 'Not enough cash.' };
  walletMove(S, -charge, `${def.label} · ${biz.name}`, 'business');
  biz.improvements[id] = { year: S.year, level: (prev.level || 0) + 1 };
  if (id === 'catalog') { biz.monthlyRev = Math.round(biz.monthlyRev * 1.08); biz.monthlyCost = Math.round(biz.monthlyCost * 1.04); }
  if (id === 'equipment') {
    biz.monthlyCost = Math.round(biz.monthlyCost * .97);
    biz.capitalInvested = (Number(biz.capitalInvested) || 0) + cost;
    biz.totalCapitalIn = (biz.totalCapitalIn || biz.capitalInvested - cost) + cost;
  }
  if (id === 'rebrand') biz.repeatRate = Math.min(.95, (biz.repeatRate ?? .5) + .03);
  recordJournal(S, `${def.label} at ${biz.name}. ${def.desc}.`, 'career');
  return { ok: true, msg: `${def.label}: ${def.desc}.` };
}
