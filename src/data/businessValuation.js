import { missingCountry } from './countries.js';
import{receivableValue}from'../systems/companyReceivables.js';
import{wageFactor}from'./economy.js';
import{equipmentAssetValue,gearBookNow}from'../systems/companyEquipment.js';
export function serverAssetValue(biz){const s=biz?.tech?.servers;if(!s)return 0;return [...(s.racks||[]),...(s.pending?[s.pending]:[])].reduce((n,r)=>n+Math.max(0,Math.floor((r.bookValue??r.cost??0)*.7*(r.condition??100)/100*(r.failed?.3:1))),0);}
/* Game resale estimate, shared by portfolio, exits and net worth.
   Retained cash is a real separate pool; cumulative P&L is not cash. */

/* v518 - capital invested is money from the year it went in, and nothing moved it, so a business founded in 2026 was
   still valued on 2026 money in 2035 and sold for it. Once a year the figure is moved to the year being played, at the
   same wage index the game uses for every other stored price, so the card, the exit valuation and the salvage all read
   one year. A business with no recorded year starts its clock at the year it is first seen: its figure does not move. */
/* v613 - THE RESTATEMENT IS SAID OUT LOUD. This moves the shop's capital once a year and, until now, nothing on any screen
   said so: money appeared in the shop's cash in one month with no row to name it. It is not a profit and loss item, so it
   does not belong in the statement, but the month carries the movement as its own record for the money block to print:
   { fromYear, toYear, fromLocal, toLocal, deltaLocal }. It is null in every month that did not restate. */
export function keepCapitalCurrent(S, biz) {
  if (!biz || biz.dead) return null;
  const y = Number(S && S.year) || 0;
  const from = Number(biz.capitalYear);
  if (!from) { biz.capitalYear = y; return null; }
  if (!y || from === y) return null;
  const c = biz.country || (S && S.country) || missingCountry();
  const f = wageFactor(c, y) / (wageFactor(c, from) || 1);
  let restated = null;
  if (Number.isFinite(f) && f > 0) {
    const was = Math.round(Number(biz.capitalInvested) || 0);
    biz.capitalInvested = Math.round(was * f);
    const deltaLocal = biz.capitalInvested - was;
    if (deltaLocal) restated = { fromYear: from, toYear: y, fromLocal: was, toLocal: biz.capitalInvested, deltaLocal };
  }
  biz.capitalYear = y;
  return restated;
}
/* v624 - THE EARNINGS TERM IS THE TRAILING AVERAGE OF THE MONTHS THAT ACTUALLY SETTLED, AND IT RAMPS IN. One month set
   the whole multiple: a profitable month followed by a losing one moved his Manchester roastery by 1,213,632 in a single
   month (33.6 x the profit), and two loss-makers with the same set-up shared a value exactly because a loss read as zero.
   Now the term is the average of the newest 12 settled months (biz.history stores up to 24), divided by the months that
   settled: a month that never happened is not a month that earned nothing, and only a month that settled at zero counts
   as a zero. The multiple ramps in linearly with the evidence behind it, so a young business is not priced on one month
   as if it were a year. A losing average still adds nothing: the asset floor holds, because salvage prices the downside
   at 0.5 x capital and a value under liquidation would contradict the exit.
   Weak7-A: the sale value is an SDE multiple, not capital PLUS a multiple. 0.7 x capital + 2.8 years of profit
   double-counted the same money (a Saudi cafe returned 1.92x its launch capital on sale after one year, 2.19x with
   the year's net). A buyer pays for earnings OR for the assets, whichever is worth more: value is the greater of
   the 0.5 x capital asset floor (the salvage line) and 2.4 x annualised average net (MODELLED SDE multiple, in the
   real 2-3x range for a small cafe/shop; the game's net is after staff wages, so no owner-salary addback is
   modelled), plus retained cash and assets, which are real separate pools. An immediate sale therefore returns
   the floor, never a flip profit. capitalLine stays the 0.7 x capital BOOK carrying line for net worth (v767);
   it is no longer added into the sale price. */
function settledRows(rows, cap) {
  const out = [];
  for (const row of (Array.isArray(rows) ? rows : [])) {
    if (!row) continue;
    const n = Number(row.net);
    if (!Number.isFinite(n)) continue;
    out.push({
      year: Number(row.year) || 0, month: Number(row.month) || 0, net: n,
      kept: Math.round(n + (Number(row.contractIn) || 0) - (Number(row.materials) || 0))
    });
  }
  out.sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month));
  return out.slice(0, cap);
}
/* v624 - ONE VALUATION OWNER, ONE NUMBER, EVERYWHERE. A company used to be valued two ways: its own card read
   companyValuation (gear + brand + goodwill) while net worth and every sale read businessValuation (0.7 x capital + the
   earnings multiple), and neither counted the money in the company's account, so moving 30,000,000 into his own company
   took 30,000,000 off his net worth. The parts are computed here once, and the card, the sale and net worth all read them:
   - a construction company: gear at its condition + brand + 24 x ramp x the average kept of its settled months + the money
     in its account, named as its own line, because a buyer gets that money too;
   - every other business: the greater of the 0.5 x capital asset floor and 2.4 x annualised average net (ramped
     by settled months), + retained cash + assets (weak7-A SDE valuation; see above). */
function isSiteCompany(biz) {
  return !!biz && (biz.enterprise?.sector === 'construction' || biz.customProfile?.sector === 'construction');
}
export function businessValueParts(biz, S) {
  const empty = { value: 0, settledMonths: 0, multiple: 0, gear: 0, brand: 0, goodwill: 0, account: 0, capitalLine: 0, earnings: 0, cash: 0, assets: 0, floor: 0, sdeValue: 0 };
  if (!biz || biz.dead) return empty;
  if (isSiteCompany(biz)) {
    const t = biz.construction?.treasury || {};
    const months = settledRows(t.history, 12);
    const settled = months.length;
    const keptAvg = settled ? months.reduce((n, m) => n + m.kept, 0) / settled : 0;
    const ramp = Math.min(1, settled / 12);
    const gear = (biz.equipment?.lots || []).reduce((n, l) => n + (l.leased ? 0 : Math.round(gearBookNow(l, S) * (Number(l.condition) || 0) / 100)), 0);
    const brand = Math.round(Number(biz.brandValue) || 0);
    /* TWO MULTIPLES, ONE BAND. A shop's earnings value is 2.4 x annualised average net (28.8 months, weak7-A); a
       construction company's goodwill is 24 months of its average kept (net + contract instalments - materials, the
       cash the month leaves behind), on top of gear and brand, which are its asset floor. Kept and net are the same
       kind of figure, so these sit in one band. Both constants are modelled game balance, not measurements. */
    const multiple = keptAvg > 0 ? 24 : 0;
    const goodwill = keptAvg > 0 ? Math.round(keptAvg * 24 * ramp) : 0;
    const account = Math.round(Number(t.balance) || 0);
    return { ...empty, gear, brand, multiple, goodwill, account, settledMonths: settled, value: gear + brand + goodwill + account };
  }
  let months = settledRows(biz.history, 12);
  if (!months.length) {
    const n = Number(biz.lastPL && biz.lastPL.net);
    if (Number.isFinite(n)) months = [{ net: n }];
  }
  const settled = months.length;
  const avgNet = settled ? months.reduce((sum, m) => sum + m.net, 0) / settled : 0;
  const ramp = Math.min(1, settled / 12);
  /* Six-lives zombie: a business that has not traded in over six months
     (or never settled a month in its first year) sold at full price on
     stale earnings. Dormant: no earnings term, capital at salvage-ish
     0.3, cash and assets still real. */
  const nowIdx = S ? (Number(S.year) || 0) * 12 + (Number(S.month) || 0) : null;
  const newest = months.find(m => m.year);
  const foundedIdx = (Number(biz.foundedYear) || 0) * 12 + (Number(biz.foundedMonth) || 1);
  const dormant = nowIdx != null && ((newest && nowIdx - (newest.year * 12 + newest.month) > 6)
    || (!settled && foundedIdx > 0 && nowIdx - foundedIdx > 12));
  const capital = Math.max(0, Number(biz.capitalInvested) || 0);
  const capitalLine = Math.round(capital * (dormant ? .3 : .7));
  /* Weak7-A SDE valuation: earnings value OR asset floor, not both. */
  const floor = Math.round(capital * (dormant ? .3 : .5));
  const sdeValue = dormant ? 0 : Math.round(Math.max(0, avgNet) * 12 * 2.4 * ramp);
  const earnings = Math.max(0, sdeValue - floor);
  const cash = Math.max(0, Number(biz.retainedCash) || 0);
  const assets = serverAssetValue(biz) + equipmentAssetValue(biz) + receivableValue(biz);
  return { ...empty, capitalLine, earnings, cash, assets, floor, sdeValue, settledMonths: settled, dormant: !!dormant, value: Math.max(floor, sdeValue) + cash + assets };
}
export function businessValuation(biz, S) {
  const equity = Math.max(0, Math.min(1, (biz?.equityOwned ?? 100) / 100));
  return Math.round(businessValueParts(biz, S).value * equity);
}
/* v767 - WHAT THE SHOP IS WORTH ON THE BOOKS, WHICH IS NOT WHAT A BUYER WOULD PAY FOR IT.
   Net worth counted a business at 0.7 x capital + 2.8 years of its average profit + its cash + its assets. The profit multiple is a SALE
   PRICE: on the live tree an Egyptian household shop that had settled thirteen months showed 5,304,849 of profit, 5,202,551 of it already
   sitting in the player's cash, and a company line of 13,836,521 - so his net worth rose 18,913,608, 3.57 times what the shop had actually
   earned. The multiple was counting the same money a second time, on the one number a player uses as a score.
   Until it is sold, a business is carried at what it holds: its capital, its stock, its cash, and its equipment and receivables. The multiple
   stays on the card, labelled as what someone would pay for it, and it reaches the player's net worth when he sells and the buyer's money
   arrives as cash. */
export function companyStockValue(biz) {
  const t = biz && (biz.enterprise || biz.tech);
  if (!t) return 0;
  if (biz.catalog && Array.isArray(biz.catalog.items)) {
    return Math.round(biz.catalog.items.reduce((n, i) => n + Math.max(0, Number(i.stock) || 0) * Math.max(0, Number(i.cost ?? i.input) || 0), 0));
  }
  const units = Math.max(0, Number(t.stock) || 0);
  const unit = Math.max(0, Number(t.unitCost) || 0);
  return Math.round(units * unit);
}
export function companyBookValue(S, biz) {
  const parts = businessValueParts({ ...biz, equityOwned: 100 }, S);
  /* A construction company's books are its gear, its brand and the money in its account: it has no 0.7 x capital line and no retained-cash
     line, so reading only the shop's three parts would have carried it at zero and taken a site company off his net worth entirely. */
  if (isSiteCompany(biz)) return Math.round(parts.gear + parts.brand + parts.account + companyStockValue(biz));
  return Math.round(parts.capitalLine + companyStockValue(biz) + parts.cash + parts.assets);
}
export function businessSalvage(biz) {
  const equity = Math.max(0, Math.min(1, (biz?.equityOwned ?? 100) / 100));
  return Math.round((Math.max(0, Number(biz?.capitalInvested) || 0) * .5 + Math.max(0, Number(biz?.retainedCash) || 0)+serverAssetValue(biz)+equipmentAssetValue(biz)+receivableValue(biz)) * equity);
}
