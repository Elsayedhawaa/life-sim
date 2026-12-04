import{receivableValue}from'../systems/companyReceivables.js';
import{wageFactor}from'./economy.js';
import{equipmentAssetValue}from'../systems/companyEquipment.js';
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
  const c = biz.country || (S && S.country) || 'egy';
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
   as a zero. The multiple ramps in linearly with the evidence behind it, 33.6 x min(1, settledMonths / 12), so a young
   business is not priced on one month as if it were a year. A losing average still adds nothing: the asset floor holds,
   because salvage prices the downside at 0.5 x capital and a value under liquidation would contradict the exit. */
function settledRows(rows, cap) {
  const out = [];
  for (const row of (Array.isArray(rows) ? rows : [])) {
    if (!row) continue;
    const n = Number(row.net);
    if (!Number.isFinite(n)) continue;
    out.push({ year: Number(row.year) || 0, month: Number(row.month) || 0, net: n });
  }
  out.sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month));
  return out.slice(0, cap);
}
export function businessValuation(biz) {
  if (!biz || biz.dead) return 0;
  let months = settledRows(biz.history, 12);
  if (!months.length) {
    const n = Number(biz.lastPL && biz.lastPL.net);
    if (Number.isFinite(n)) months = [{ net: n }];
  }
  const settled = months.length;
  const avgNet = settled ? months.reduce((sum, m) => sum + m.net, 0) / settled : 0;
  const ramp = Math.min(1, settled / 12);
  const equity = Math.max(0, Math.min(1, (biz.equityOwned ?? 100) / 100));
  return Math.round((Math.max(0, Number(biz.capitalInvested) || 0) * .7 + Math.max(0, avgNet) * 12 * 2.8 * ramp + Math.max(0, Number(biz.retainedCash) || 0)+serverAssetValue(biz)+equipmentAssetValue(biz)+receivableValue(biz)) * equity);
}
export function businessSalvage(biz) {
  const equity = Math.max(0, Math.min(1, (biz?.equityOwned ?? 100) / 100));
  return Math.round((Math.max(0, Number(biz?.capitalInvested) || 0) * .5 + Math.max(0, Number(biz?.retainedCash) || 0)+serverAssetValue(biz)+equipmentAssetValue(biz)+receivableValue(biz)) * equity);
}
