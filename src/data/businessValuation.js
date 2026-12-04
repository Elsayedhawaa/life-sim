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
export function businessValuation(biz) {
  if (!biz || biz.dead) return 0;
  const wages = (biz.staff || []).reduce((sum, st) => sum + (Number(st.wageLocal) || 0), 0);
  const rent = Number(biz.premises?.monthlyRentLocal) || 0;
  /* Earnings count only after a month has actually traded: a business that has not yet closed a month (lastPL empty) is worth its assets, not a projection, or launch-then-sell would print money. */
  const lastNet = !biz.lastPL?0:biz.lastPL ? Number(biz.lastPL.net) || 0 : (Number(biz.monthlyRev) || 0) - (Number(biz.monthlyCost) || 0) - wages - rent;
  const equity = Math.max(0, Math.min(1, (biz.equityOwned ?? 100) / 100));
  return Math.round((Math.max(0, Number(biz.capitalInvested) || 0) * .7 + Math.max(0, lastNet) * 12 * 2.8 + Math.max(0, Number(biz.retainedCash) || 0)+serverAssetValue(biz)+equipmentAssetValue(biz)+receivableValue(biz)) * equity);
}
export function businessSalvage(biz) {
  const equity = Math.max(0, Math.min(1, (biz?.equityOwned ?? 100) / 100));
  return Math.round((Math.max(0, Number(biz?.capitalInvested) || 0) * .5 + Math.max(0, Number(biz?.retainedCash) || 0)+serverAssetValue(biz)+equipmentAssetValue(biz)+receivableValue(biz)) * equity);
}
