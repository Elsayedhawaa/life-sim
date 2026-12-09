import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as P from '../src/systems/businessPremises.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { shelfCosts } from '../src/systems/businessCatalog.js';

/* v694 - ONE CONVERTER ON BOTH SIDES OF THE SHELF.
   The month prices what it sells with catalogPriceLocal: the trade's country, then the business's book. The four places that
   price what the shop BUYS - the opening order, a hand order, the shop's standing order and the shelf's fallback unit cost -
   read localPrice0 with the trade's typeId and no business, so the conversion stopped at the HOUSEHOLD's country. For a shop
   whose money is not the household's those are different money, and the goods line came out in the wrong one:
     a British cafe kept by an Egyptian player, months 4 to 7: goods share of takings 0.382, 1.082, 3.424, 3.520
     an Egyptian cafe kept by a British player, the same months:        0.237, 0.080, 0.028, 0.017
   against a reference 0.382 for the same cafe in a household of its own country: the item rows summed, at the current
   catalogue unit costs a new shop buys and carries its shelf at (route (b), decided 9 Dec 2026; existing saves keep
   legacy costs). The catalogue's current-cost share is 0.382 (w472 pins it: cogs 2,439 on revenue 6,381), and the
   goods line is the item rows summed, so the month no longer contradicts its own ledger. The first overstates goods 15 times over
   and the second charges almost nothing for them, and both read a plausible-looking month on the screen.
   THE ASSERTION IS THE ONE THAT MATTERS TO A PLAYER: a shop's stock costs it the same and its goods take the same share of
   its takings whichever country its owner happens to live in. The month after the shop's own standing order lands is the one
   that reads it, so four months are settled and the last three are checked. */
function shop(tradeCountry, homeCountry, seed = 5) {
  const S = createNewLifeState({ country: tradeCountry, seed });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 40; S.money.cash = 1e12;
  const bp = B.listAllBusinessVentures(S).find(b => b.id === 'cafe');
  const u = P.listCommercialPremises(S, null, tradeCountry, tradeCountry, bp, { typeId: bp.id }).find(x => Number(x.areaM2) === 45);
  const r = B.createBusiness(S, 'cafe', 'T', { unitId: u.unitId, unitLabel: u.label, unitRent: u.monthlyRentLocal, unitCondition: 90, mode: 'full_time', runBy: 'self' });
  assert.ok(r.ok, 'the cafe opens: ' + (r.msg || ''));
  const biz = S.career.businesses.at(-1);
  /* the owner moves: the shop stays where it is and keeps its own books, which is what a business abroad does */
  S.country = homeCountry;
  const rows = [];
  for (const m of [4, 5, 6, 7]) { S.month = m; const pl = computeBusinessMonthFull(S, biz); rows.push({ m, rev: pl.revenue, goods: pl.goods, itemCogs: Math.round((pl.items || []).reduce((a, i) => a + (Number(i.cogs) || 0), 0)), share: pl.revenue > 0 ? pl.goods / pl.revenue : null }); }
  return { biz, rows, shelfEspresso: Number(shelfCosts(biz).espresso) || 0 };
}
const ukHome = shop('gbr', 'gbr');
const ukAbroad = shop('gbr', 'egy');
const egHome = shop('egy', 'egy');
const egAbroad = shop('egy', 'gbr');
const pct = v => (v * 100).toFixed(1) + '%';

/* the reference: a cafe in a household of its own country, and its goods line is its item rows summed */
for (const r of ukHome.rows) assert.ok(r.share !== null && Math.abs(r.share - 0.382) < 0.02, 'gbr cafe at home, month ' + r.m + ': goods ' + pct(r.share) + ' of takings');
for (const r of egHome.rows) assert.ok(r.share !== null && Math.abs(r.share - 0.382) < 0.02, 'egy cafe at home, month ' + r.m + ': goods ' + pct(r.share) + ' of takings');
for (const rows of [ukHome.rows, ukAbroad.rows, egHome.rows, egAbroad.rows]) {
  for (const r of rows) assert.equal(r.goods, r.itemCogs, 'month ' + r.m + ': goods line ' + r.goods + ' is the item rows summed ' + r.itemCogs);
}

/* the same cafe, kept from the other country: the goods share must not move */
for (const r of ukAbroad.rows) {
  const ref = ukHome.rows.find(x => x.m === r.m);
  assert.ok(r.share !== null, 'gbr cafe kept from Egypt, month ' + r.m + ': the month settled');
  assert.ok(Math.abs(r.share - ref.share) < 0.01, 'gbr cafe kept from Egypt, month ' + r.m + ': goods ' + pct(r.share) + ' of takings against ' + pct(ref.share) + ' for the same cafe at home');
}
for (const r of egAbroad.rows) {
  const ref = egHome.rows.find(x => x.m === r.m);
  assert.ok(r.share !== null, 'egy cafe kept from Britain, month ' + r.m + ': the month settled');
  assert.ok(Math.abs(r.share - ref.share) < 0.01, 'egy cafe kept from Britain, month ' + r.m + ': goods ' + pct(r.share) + ' of takings against ' + pct(ref.share) + ' for the same cafe at home');
}

/* and the stock itself costs the shop the same: the unit cost is in the shop's money, not the owner's */
assert.ok(Math.abs(ukAbroad.shelfEspresso - ukHome.shelfEspresso) < 0.02, 'a gbr cafe pays ' + ukHome.shelfEspresso + ' for a unit of espresso whether its owner lives in Britain or in Egypt, not ' + ukAbroad.shelfEspresso);
assert.ok(Math.abs(egAbroad.shelfEspresso - egHome.shelfEspresso) < 0.02, 'an egy cafe pays ' + egHome.shelfEspresso + ' for a unit of espresso whether its owner lives in Egypt or in Britain, not ' + egAbroad.shelfEspresso);
console.log('ok v694 cross-currency goods');
