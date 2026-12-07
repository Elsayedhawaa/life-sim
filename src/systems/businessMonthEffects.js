/* v838 - ONE STAFF SAVINGS FOLD, FOR BOTH SETTLEMENTS.
   A business has two months: computeBusinessMonthFull (businessMonthly.js, the one the tick calls at economyEngine.js:1256
   and the one every card quotes) and computeBusinessMonth (businessEngine.js, the preview month the decision quotes and the
   branch screens settle). Only the first ran the monthEffects fold, so the same shop priced -38,159 on the preview and
   +4,403 on the month the player is actually charged: a branch preview that showed a worse month than the one that settles
   would ship as a lie on screen. Parent ruling, 7 Dec 2026: the two settlements must agree and the full one is right.

   The rule is the one the monthly settle has carried since v2.20 (the cost identity) and v775 (a trade whose cost row records
   a total already has its people inside that total, so the saving is inside it too and no line is written):
     - the role part of the effects is re-priced on the takings the month really made, against the base the roles were priced
       on, so a shop that traded above its baseline earns the share on the trade it did;
     - a negative cost is the "Staff savings" line and the month's costs fall by it;
     - a positive cost lands in other and costs rise by it;
     - under v775 nothing is written when the trade's cost row records a total (recordedTotalWins).
   Both settlements call this one function, so the two months cannot drift apart again. */
export function applyStaffSavingsFold(biz, pl, meIn) {
  if (!pl || typeof pl !== 'object') return pl;
  const me = (meIn && typeof meIn === 'object') ? meIn : ((biz && typeof biz.monthEffects === 'object' && biz.monthEffects) || {});
  const costAdd = Number(me.costAdd) || 0;
  const roleCostAdd = Number(me._roleCostAdd) || 0;
  const roleBase = Number(me._roleBase) || 0;
  const roleScale = roleBase > 0 && Number(pl.revenue) > 0 ? Number(pl.revenue) / roleBase : 1;
  const meCostAdd = costAdd - roleCostAdd + Math.round(roleCostAdd * roleScale);
  if (meCostAdd === 0) return pl;
  if (meCostAdd < 0 && pl.recordedTotalWins === true) {
    /* nothing charged, nothing saved, and no saving line on the month: the row's total is the whole cost of trading */
    pl.staffSavingsInRow = true;
    return pl;
  }
  /* v891 - A REFUND THAT IS NOT THE STAFF'S DOES NOT WEAR THE STAFF'S NAME (parent, 7 Dec 2026). This fold put every negative
     month-effect cost into pl.staffSavings, so an operations refund (a delivery, a stock action, anything stamped into the same
     object) printed as "Staff savings" and made the crew look like it had paid for itself. The role part is the staff's own
     saving and keeps that line; anything else credits its own row, named for what it is. */
  const roleCredit = Math.round(roleCostAdd * roleScale);
  const opsCredit = costAdd - roleCostAdd;
  if (roleCredit < 0) {
    if (pl.recordedTotalWins === true) pl.staffSavingsInRow = true;
    else { pl.staffSavings = (Number(pl.staffSavings) || 0) + (-roleCredit); pl.costs = (Number(pl.costs) || 0) + roleCredit; }
  } else if (roleCredit > 0) {
    pl.other = (Number(pl.other) || 0) + roleCredit;
    pl.costs = (Number(pl.costs) || 0) + roleCredit;
  }
  if (opsCredit < 0) {
    if (pl.recordedTotalWins === true) pl.monthEffectCreditInRow = true;
    else {
      pl.monthEffectCredit = (Number(pl.monthEffectCredit) || 0) + (-opsCredit);
      pl.monthEffectCreditLabel = String(me.label || me.name || '').trim() || 'Month effect credit';
      pl.costs = (Number(pl.costs) || 0) + opsCredit;
    }
  } else if (opsCredit > 0) {
    pl.other = (Number(pl.other) || 0) + opsCredit;
    pl.costs = (Number(pl.costs) || 0) + opsCredit;
  }
  return pl;
}
