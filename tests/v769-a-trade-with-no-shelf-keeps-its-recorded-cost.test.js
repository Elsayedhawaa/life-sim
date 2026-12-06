import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as M from '../src/systems/businessManager.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import * as R from '../src/systems/businessRoles.js';
import { stockShareFor } from '../src/data/ventureCatalog.js';

/* v769 - A RATE ON WHAT THE SHOP BUYS NEEDS A SHOP THAT BUYS SOMETHING.
   v689 anchored the trade-cost line at 1522 of cost on 39,530 of purchases - 3.85 per cent of takings - because the reference
   greengrocer's pitch pays that on the stock it sells. That is a rate on PURCHASES, so it only means anything for a trade that
   resells a shelf. It was applied to every rented trade instead, and for a trade with no shelf it did not re-price the cost, it
   REPLACED it: an Egyptian logistics company whose row declares 486,300 EGP a month of cost (9,295 USD, priced at the row's own
   money) was charged 53,015 on a 796,055 month, and the figure its row states was never read at all. A logistics company with no
   operating costs is not a margin fault, it is a cost that never reached the month.

   THE RATE STAYS WHERE IT WAS SOURCED. A trade that does buy stock - the retail shop at 65.1 per cent of takings, the bakery at
   23.9 - still pays the rate on the door, and this test holds it to that so the fix cannot quietly become a change of rate.
   SHOPS ALREADY OPEN DO NOT MOVE. The rule rides on tradeCostRecordedV769, set at launch, so a business that is already trading
   keeps the cost line it has been settling with. The third assertion below is the same business with the flag taken off, which is
   what every save written before this version looks like. */
function settle(country, id, months = 1, mutate = null) {
  const S = createNewLifeState({ country, seed: 1, familyTier: 'wealthy', birthYear: 1995 });
  ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e13;
  S.education.degrees.push('law', 'pharmacy', 'medicine', 'business');
  const bp = B.listAllBusinessVentures(S).find(b => b.id === id);
  const ev = B.evaluateBusinessLaunch(S, bp);
  assert.ok(ev.ok, id + ' in ' + country + ' should be launchable for this test: ' + (ev.locks || []).join(' '));
  const sl = M.managerShortlist(S, { country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [] });
  B.createBusiness(S, id, 'T', { runBy: 'manager', manager: sl[2] || sl[0], mode: 'full_time' });
  const biz = S.career.businesses.at(-1);
  if (mutate) mutate(biz, S);
  let pl = null;
  for (let m = 0; m < months; m++) {
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    for (const a of [...(biz.managerAsks || [])]) { try { M.answerManagerAsk(S, biz, a.id, true); } catch (e) {} }
    pl = computeBusinessMonthFull(S, biz);
    biz.lastPL = null;
    if (!pl) break;
  }
  return { biz, pl };
}

/* ONE: the row's own cost reaches the month. A logistics company is the trade that showed it worst - 79.8 per cent margin on the
   launch month because nine tenths of its declared cost was never charged - and a pharmacy is the second, at 48.1. Both now pay
   what their rows say, within the overhead lines that are re-priced on the real floor. */
for (const [country, id, label] of [['egy', 'logistics', 'logistics'], ['egy', 'pharmacy', 'pharmacy']]) {
  const { biz, pl } = settle(country, id);
  assert.equal(stockShareFor(id), 0, label + ' buys no stock, so the rate on purchases has nothing to be a rate of');
  assert.ok(biz.tradeCostRecordedV769 === true, label + ' launched now carries the recorded-cost rule');
  const declared = Number(biz.monthlyCost) || 0;
  assert.ok(declared > 0, label + ' row must declare a monthly cost, or this test is measuring nothing');
  /* v771: the row's total is charged whole, scaled to the takings the month settled at, with the people inside it. The staff's own
     cost saving is a separate named line (v772), so costs + saving is the row's scaled total. */
  assert.equal(pl.recordedTotalWins, true, label + ' launched now charges its row total');
  const scaled = Math.round(pl.recordedCostTotal * pl.revenue / pl.recordedCostRevenue);
  /* v775 - and the roster's cost saving does NOT ride on top of it: the people are inside the row's total, so what they save is
     inside it too. The saving that is actually charged is pl.staffSavings, and for this trade it is now zero. */
  const saving = -(Number(pl.staffSavings) || 0);
  const gap = Math.abs(pl.costs + saving - scaled) / scaled;
  assert.ok(gap < 0.02, label + ' in ' + country + ': costs ' + pl.costs + ' + staff saving ' + saving + ' against the row total ' + scaled + ' for a month this size (gap ' + (gap * 100).toFixed(1) + '%)');
}

/* TWO: a trade that DOES buy stock still pays the rate, and the rate is still 1522 on 39,530. This is the assertion that stops
   the fix from becoming a rate change: the retail shop is the trade the rate was anchored on, and its trade cost is still a share
   of what it buys. */
{
  const { biz, pl } = settle('egy', 'retail_shop');
  assert.ok(stockShareFor('retail_shop') > 0, 'the retail shop is the trade the 3.85 per cent rate was anchored on');
  assert.ok(biz.tradeCostRecordedV769 === true, 'a shop launched now carries the flag');
  const share = (Number(pl.tradeCost) || 0) / Math.max(1, Number(pl.revenue) || 0);
  /* The rate is charged on the door the shop is assumed to take, and only the served part of that door becomes takings, so the
     line reads as a little under 3.85 per cent of what the shop actually sells. What matters is that it is still a rate on the
     door and not the row's recorded figure, which is what the second assertion holds. */
  assert.ok(share > 0.015 && share < B.TRADE_COST_SHARE_OF_TAKINGS + 0.001,
    'a retail shop pays ' + (share * 100).toFixed(2) + ' per cent of takings as trade cost, and the sourced rate is ' +
    (B.TRADE_COST_SHARE_OF_TAKINGS * 100).toFixed(2) + ' on the door it is assumed to take; a shop with a shelf keeps the rate on what it buys');
  assert.ok(Number(pl.tradeCost) < 0.5 * (Number(biz.monthlyCost) || 1),
    'a retail shop pays ' + Math.round(pl.tradeCost) + ' of trade cost against the ' + Math.round(biz.monthlyCost) +
    ' its row records, so the recorded figure did not take the line over from the rate');
}

/* THREE: a business already open does not move. The same logistics company with the launch flag taken off - which is what every
   save written before this version holds - settles the line it has always settled. If this assertion ever fails, the fix has
   reached into saves that were promised not to move. */
{
  const before = settle('egy', 'logistics', 1, (biz) => { delete biz.tradeCostRecordedV769; });
  const after = settle('egy', 'logistics');
  assert.ok(Number(before.pl.other) < 0.25 * Number(before.biz.monthlyCost),
    'a logistics company already trading keeps the line it settles today (' + Math.round(before.pl.other) + ' of ' +
    Math.round(before.biz.monthlyCost) + ' declared); existing saves must not move');
  assert.ok(Number(after.pl.other) > 3 * Number(before.pl.other),
    'a logistics company launched now pays its declared cost (' + Math.round(after.pl.other) + ') where the old rule paid ' +
    Math.round(before.pl.other) + ', so the flag is doing the work and not the calendar');
}
/* FIVE: the saving follows the mechanism, not the trade's name. A trade whose row records a total charges none of the roster's
   cost saving, because the people and their efficiency are already inside that total; a trade whose row is a rate on what it buys
   still charges it, because nothing about its till or its stock control is inside a share of its purchases. */
{
  const total = settle('usa', 'logistics');
  assert.equal(total.biz.tradeCostRecordedV769, true, 'a logistics company records a total');
  assert.equal(Math.round(Number(total.pl.staffSavings) || 0), 0,
    'a trade whose row records a total charges no roster saving, and its month says so (' + (total.pl.staffSavings || 0) + ')');
  const stock = settle('egy', 'retail_shop');
  assert.ok((Number(stock.pl.staffSavings) || 0) > 0,
    'a trade whose row is a rate on what it buys still charges the roster saving (' + Math.round(Number(stock.pl.staffSavings) || 0) + ')');
}
{
  const { pl } = settle('usa', 'law_firm');
  /* v816, ruled by the owner: THE FLOOR IS RIGHT AND THE NEGATIVE LINE WAS THE NONSENSE. A residual line going below zero is not a
     fact about the trade, it is arithmetic left over. The month books the larger of the row's recorded total and rent plus payroll
     plus manager, and where the named cost exceeds the row it SAYS so in words. What this holds: the shortfall is named, the words
     are there, no line item is negative, and the month's cost is at least the named floor - so a month that went quiet about it,
     or one that quietly charged less than the people and the rent, still fails. */
  const named = (Number(pl.rent) || 0) + (Number(pl.payroll) || 0) + (Number(pl.manager) || 0);
  assert.ok(pl.costContradiction > 0,
    'a US law firm whose payroll, rent and overheads exceed its row total has a shortfall to name: ' + pl.costContradiction);
  assert.ok(String(pl.costContradictionNote || '').length > 40 && /shortfall/i.test(pl.costContradictionNote),
    'and the month says so in words rather than going quiet: ' + pl.costContradictionNote);
  assert.ok(Number(pl.other) >= 0,
    'no negative residual line: the month does not print ' + pl.other + ' as a cost');
  assert.ok(Number(pl.costs) >= named - 1,
    'the month books at least rent plus payroll plus manager: ' + pl.costs + ' against ' + named);
  assert.ok(Number(pl.costs) >= Number(pl.recordedCostTotal) - 1,
    'and at least the row total it records: ' + pl.costs + ' against ' + pl.recordedCostTotal);
}
{
  const { biz, pl } = settle('usa', 'logistics');
  assert.equal(biz.roleCeilingV772, true);
  assert.ok(pl.staffRevenueShare > 0 && pl.staffRevenueShare <= 0.16 && /per cent of takings/.test(pl.staffLiftNote || ''), 'roster sum is capped and printed: ' + pl.staffLiftNote);
  const { pl: old } = settle('usa', 'logistics', 1, (b, S) => { delete b.roleCeilingV772; R.stampMonthEffects(S, b); });
  assert.ok(old.staffRevenueShare > 0.2, 'a roster launched before v772 keeps its uncapped sum (' + old.staffRevenueShare + ')');
}
console.log('ok v769 a trade with no shelf keeps its recorded cost');
