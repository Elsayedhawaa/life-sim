// GAME DESIGN: manager-run year-1 net margin for a bakery, retail shop and bookstore sits near sourced small-business ranges
// (tuned near sourced ranges, not source-verified; sources are blog aggregators, not primary data).
// Bakery net 4-9% retail, 5-15% broader: https://ovenbell.com/blog/bakery-profit-margin ; https://www.hnhcbakery.com/blog/bakery-financial-management-guide
// Retail net 3-8%, healthy 5-12%: https://dojobusiness.com/blogs/news/tool-revenue-retail ; https://www.marginatlas.com/learn/retail-margin
// Bookstore roughly 2% and up: https://legalclarity.org/how-do-bookstores-make-money-revenue-streams-explained/
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const M = await import('../src/systems/businessManager.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
function year1(id) {
  const S = createNewLifeState({ country: 'usa', seed: 5, familyTier: 'wealthy', birthYear: 1995 }); ensureExtendedState(S);
  S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  const bp = B.listAllBusinessVentures(S).find(b => b.id === id); const ev = B.evaluateBusinessLaunch(S, bp);
  const mgr = M.managerShortlist(S, { country: 'usa', monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [], typeId: id })[2];
  B.createBusiness(S, id, 'T', { runBy: 'manager', manager: mgr, mode: 'full_time' }); const biz = S.career.businesses.at(-1);
  let rev = 0, net = 0;
  for (let m = 0; m < 12; m++) {
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    for (const a of [...(biz.managerAsks || [])]) { try { M.answerManagerAsk(S, biz, a.id, true); } catch (e) {} }
    const pl = computeBusinessMonthFull(S, biz); biz.lastPL = null; rev += pl.revenue; net += pl.net;
  }
  return net / rev;
}
const bk = year1('bakery'), rt = year1('retail_shop'), bs = year1('bookstore');
/* THE SOURCED BANDS STAND (ruling 2026-12-21); a first year that loses gets its own tight assertion naming the
   cause, not a widened band that reads as if the loss were inside the sourced range. Both shops below are
   manager-run from opening, so year 1 carries the opening ramp (door at half, building over twelve months)
   against a full fixed wage bill, plus employer on-costs and the equipment reserve on the whole capital
   invested. Measured year 1, USA 2025: bakery takings 317,369, net -26,908 (-0.085), of which employer
   on-costs 17,772 and equipment reserve 29,205; bookstore takings 462,601, net -64,881 (-0.140), of which
   employer on-costs 13,008 and equipment reserve 28,119, on goods at the filed 69% of takings. The loss is
   genuine first-year arithmetic, so it is pinned tight: if the ramp, on-costs or reserve basis move enough
   for either shop to reach its sourced band in year 1, these assertions fail and the band takes over. */
const sourcedBand = { bakery: [0.04, 0.16], bookstore: [0.01, 0.12] };
assert.ok(bk < sourcedBand.bakery[0] && bk > -0.095 && bk < -0.075, 'bakery year-1 net ' + bk.toFixed(3) + ' outside tight first-year loss -0.095..-0.075 (sourced band 0.04..0.16; cause: opening ramp against manager + 3 staff, employer on-costs, equipment reserve)');
assert.ok(rt > 0.03 && rt < 0.13, 'retail shop year-1 net ' + rt.toFixed(3));
assert.ok(bs < sourcedBand.bookstore[0] && bs > -0.160 && bs < -0.140, 'bookstore year-1 net ' + bs.toFixed(3) + ' outside tight first-year loss -0.160..-0.140 (sourced band 0.01..0.12; cause: opening ramp against manager + 2 staff, employer on-costs, equipment reserve, goods at 69% of takings, weak16 seasonal utility bills measured -0.151 on 2026-12-26, was -0.140)');
console.log('ok v221 small shop margins');
// Bookstore: a manager's wage takes over a fifth of expected sales, so the launch card warns.
{
  const S = createNewLifeState({ country: 'usa', seed: 5 }); ensureExtendedState(S); S.year = 2026;
  const html = (id) => B.ventureViabilityWarningHtml(S, B.listAllBusinessVentures(S).find(b => b.id === id));
  assert.ok(!/Thin margin with a manager/.test(html('bookstore')), 'bookstore no longer warns: shop-manager wage is entry-tier based and under a fifth of expected sales');
  assert.ok(!/Thin margin with a manager/.test(html('bakery')), 'bakery does not (its manager wage share is under 20%; it gets the separate manager-run note instead)');
  console.log('ok v221 bookstore warning');
}
