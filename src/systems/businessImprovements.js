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
    costShare: .04 * level('catalog') - .03 * level('equipment'),
    /* Weak24-B: +3 repeat points a level, priced by the wave's own
       mapping (0.03 x 0.4 = 1.2% modelled demand a level). On a
       catalogue shop the wave alone was thrown away at the service
       ceiling (salon and gym settled exactly 0), so the share rides
       the door and the hand-over rate together: regulars come back
       and their usual order is served faster. Legacy trades keep the
       repeatRate write their wave already reads, never both. */
    rebrandShare: .012 * level('rebrand')
  };
}

/* Weak24-B: one read of "last month could serve no more", shared by
   the marketing gate and the rebrand gate. A month that turned trade
   away at a cap (the team's hands, the shelf, the floor, the district
   pool, a licensed roster) cannot turn more demand into more sales,
   so a demand spend there settles as a pure loss. Modelled: it reads
   the last settled month, the same basis every other gate reads. */
export function capacityBoundLastMonth(biz, opts = {}) {
  const pl = biz?.lastPL || null;
  if (!pl) return { bound: false, kind: '', reason: '' };
  if (Number(pl.handsTurnedAway) > 0) return { bound: true, kind: 'hands', reason: `Last month this firm turned away work its licensed team could not serve (modelled). More demand cannot become more sales until someone qualified is hired, so the spend would buy nothing.` };
  if (Number(pl.floorCapacity) > 0 && Number(pl.turnedAway) > 0 && Number(pl.revenue) >= Number(pl.floorCapacity)) return { bound: true, kind: 'floor', reason: 'Last month this place already served everyone its floor can hold and turned people away (modelled). More demand cannot become more sales here; a bigger place is what lifts it.' };
  if (pl.districtCeiling?.limited) return { bound: true, kind: 'district', reason: 'Last month this shop already took all the trade its district spends on this trade (modelled). More demand cannot lift it past that pool; a busier district or better prices are what move it.' };
  const chain = pl.chain || null;
  if (chain && chain.known !== false) {
    const units = Number(chain.unitsMonth) || 0, service = Number(chain.serviceUnits) || 0;
    if (chain.limit === 'stock' && opts.stock !== false) return { bound: true, kind: 'stock', reason: `Last month the shelf ran out before the customers did: ${units.toLocaleString('en-US')} items sold of ${Math.round(Number(chain.wantedUnits) || units).toLocaleString('en-US')} wanted (modelled). More demand cannot become more sales until the shelf holds more, so the spend would buy nothing.` };
    if (chain.limit === 'service' || chain.limit === 'staff' || (service > 0 && units >= service)) return { bound: true, kind: 'team', reason: `Last month the shop sold ${units.toLocaleString('en-US')} items and the team could hand over ${service.toLocaleString('en-US')} (modelled). More demand cannot become more sales until someone is hired or a shift is added, so the spend would buy nothing.` };
  }
  return { bound: false, kind: '', reason: '' };
}

export function improveBusiness(S, biz, id) {
  const def = BUSINESS_IMPROVEMENTS[id];
  if (!biz || !def || biz.dead) return { ok: false, msg: 'Business unavailable.' };
  /* Weak24-B: these three upgrades write legacy fields (monthlyRev,
     monthlyCost, repeatRate) the enterprise/tech month never reads, so
     on a detailed company every one settled exactly nothing. Refuse
     rather than take the money; the detailed desks are its upgrades. */
  if (biz.enterprise || biz.tech) return { ok: false, msg: `${def.label} is a legacy-shop upgrade and this detailed company would settle none of it (modelled). Nothing was charged.` };
  /* Weak24-B: a rebrand's +3 repeat points ride the demand wave, and
     at a capacity ceiling the wave is thrown away: salon, gym and
     fruit stall each paid 19,833-82,500 and settled exactly 0 over
     three months. Refused at the ceiling, no cash taken, the same
     capacity read the marketing gate uses. */
  if (id === 'rebrand') {
    /* A stock-bound month restocks itself; the structural ceilings
       (team, floor, hands, district) are the ones a yearly rebrand
       cannot outlive, and catalogue shops now carry the modelled
       rebrand share on door and hand-over rate (improvementLevers). */
    const cap = capacityBoundLastMonth(biz, { stock: false });
    if (cap.bound && (cap.kind === 'floor' || cap.kind === 'hands' || cap.kind === 'district')) return { ok: false, msg: `Refresh brand would buy nothing here. ${cap.reason}` };
  }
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
