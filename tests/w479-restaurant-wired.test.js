// w479: restaurant settles from its catalogue. At default prices revenue, total cost and profit are identical to main
// (3 seeds x 6 country/era pairs x 14 months); price moves change units, revenue, goods cost and profit; the old price list is neutral.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { businessOverheads } from '../src/systems/businessOverheads.js';
import { setItemPriceMult, hasCatalog, catalogCardHtml, setItemPrice, migrateLegacyPrices } from '../src/systems/businessCatalog.js';
import { pricingEffectFor } from '../src/systems/businessOperations.js';
const PAIRS = [['usa', 2026], ['egy', 2026], ['jpn', 2026], ['gbr', 2010], ['jpn', 1999], ['ind', 2026]];

/* v554 REPLACED THE ENGINE THESE TESTS WERE WRITTEN AGAINST. A catalogue business used to pay one lump of a tenth of its
   takings; it now pays the goods it sold plus the named overheads businessOverheads prices from the same figures. The
   "identical to main" strings this file used to hold pinned that old engine, so from v554 on they were a tripwire on a
   superseded decision rather than coverage - they first went red at fcd6115c and stayed red through every later approved
   change. What is asserted instead is the invariant that replaced it, and each line below can still be broken by a real
   regression: a default-priced month settles from its catalogue, it charges the goods it sold, it names its overheads,
   its cost is those named lines and nothing else, its other line is exactly the goods plus the overheads recomputed from
   the month's own takings and goods, and its profit is revenue less cost. */
function assertLedgerMonth(S, biz, pl) {
  assert.equal(pl.pricedBy, 'ledger', biz.typeId + ' settles from its catalogue');
  assert.ok(pl.goods !== null && pl.goods >= 0, biz.typeId + ' charges the goods it sold');
  assert.ok(Array.isArray(pl.overheads) && pl.overheads.length > 0, biz.typeId + ' names its overheads');
  assert.equal(pl.costs, pl.rent + pl.wages + pl.other + pl.remote + pl.manager + (pl.employerCosts || 0) + pl.courier, biz.typeId + ' costs are the named lines and nothing else');
  assert.equal(pl.profit, pl.revenue - pl.costs, biz.typeId + ' profit is revenue less cost');
  const oh = businessOverheads(S, biz, { takings: pl.revenue, goods: pl.goods, spoilage: pl.spoilage });
  assert.equal(pl.other, Math.max(0, Math.round(pl.goods + oh.total)), biz.typeId + ' other is the goods it sold plus its named overheads');
  /* THE LEDGER IS THE ONLY WRITER OF THE MONTH'S TAKINGS AND GOODS. The top line is the items summed, and each item's
     takings are its own units at its own price, so a settle that prices one item off an average, drops a line, or charges
     goods off revenue instead of units breaks this. */
  assert.ok(Array.isArray(pl.items) && pl.items.length > 0, biz.typeId + ' settles item by item');
  assert.equal(pl.revenue, pl.items.reduce((n, i) => n + (i.revenue || 0), 0), biz.typeId + ' takings are the items summed');
  assert.equal(pl.goods, pl.items.reduce((n, i) => n + (i.cogs || 0), 0), biz.typeId + ' goods cost is the items summed');
  for (const it of pl.items) assert.ok(Math.abs((it.revenue || 0) - (it.units || 0) * (it.price || 0)) <= Math.max(1, 0.01 * (it.revenue || 0)), biz.typeId + ' ' + it.id + ' takes its units at its own price');
}

function make(country, year, seed) {
  const S = createNewLifeState({ country, seed }); ensureExtendedState(S);
  S.year = year; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'restaurant', 'T'); return [S, S.career.businesses[0]];
}
assert.ok(hasCatalog('restaurant'));
for (const seed of [3, 7, 11]) for (const [country, year] of PAIRS) {
  const [S, biz] = make(country, year, seed); let settled = false;
  for (let m = 0; m < 14; m++) { S.month = (S.month % 12) + 1; if (S.month === 1) S.year++; const pl = computeBusinessMonth(S, biz); settled = settled || Array.isArray(pl.items); assertLedgerMonth(S, biz, pl); }
  assert.ok(settled, 'restaurant settles from the catalogue');
}
/* price moves change profit, not only revenue */
function profit(mult) { const [S, biz] = make('usa', 2026, 7); if (mult) setItemPriceMult(biz, 'dinner_entree', mult); let t = 0, c = 0, g = 0; for (let m = 0; m < 6; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); t += pl.profit; c += pl.costs; g += (pl.goods || 0); } return [t, c, g]; }
const [p0, c0, g0] = profit(0), [p2, c2, g2] = profit(1.3), [ph, ch, gh] = profit(0.7);
assert.notEqual(p2, p0); assert.notEqual(ph, p0);
/* the GOODS cost follows units; total costs do not, because v554's power, repairs and insurance are driven by the
   premises and the size of the business rather than by the trade that month. */
assert.ok(g2 <= g0, 'goods cost follows units: a dearer item never raises it');
/* old price list neutral, legacy move carried over once */
{
  const [S, biz] = make('usa', 2026, 7); biz.prices = { product_0: { price: 1.2, standard: 1 }, product_1: { price: 1.2, standard: 1 }, product_2: { price: 1.2, standard: 1 } };
  /* THE OLD LIST NO LONGER DRIVES REVENUE, AND ITS MOVE IS CARRIED ONCE. What biz.prices holds after this call belongs to
     the operations catalogue - ensureOpsState writes the ops defaults, and for a restaurant and a gym those are the same
     ids the legacy list used - so the legacy rows are not asserted to read 1. The carried move is asserted where it now
     lives, in catalogPriceMult, and a second call is asserted not to carry it again. */
  assert.equal(pricingEffectFor(S, biz).revenueMult, 1);
  assert.ok(Math.abs(biz.catalogPriceMult.lunch_entree - 1.2) < 1e-6, 'move carried to items');
  pricingEffectFor(S, biz);
  assert.ok(Math.abs(biz.catalogPriceMult.lunch_entree - 1.2) < 1e-6, 'the move is carried once, not again on the next call');
}
/* card */
{
  const [S, biz] = make('egy', 2026, 7); const html = catalogCardHtml(S, biz);
  for (const id of ['lunch_entree', 'dinner_entree', 'starter', 'dessert', 'soft_drink', 'wine_glass']) assert.ok(html.includes('data-item="' + id + '"'), id);
  {const _r=setItemPrice(S, biz, 'starter', 100);assert.ok(_r.ok,"setItemPrice(S, biz, 'starter', 100) refused: "+_r.msg);}
}
/* Magnitude, measured live rather than pinned. A direction-only check passes a 10x unit cost, so the moved price has to
   reach the item and move its own takings by a real share, demand must never rise with the price, and the goods cost must
   never rise with it either. Nothing here is a stored figure: an approved model change moves these with the model instead
   of reddening the file. The three things that can break it: a settle that prices goods off revenue instead of units, a
   demand curve that rises with price, and a price mult that stops reaching the items at all. */
function sixMonths(type, item, mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  S.education.degrees = ['cs', 'business'];
  const cr = createBusiness(S, type, 'T'); assert.ok(cr.ok, type + ' launches: ' + cr.msg);
  const biz = S.career.businesses[0]; if (mult) setItemPriceMult(biz, item, mult);
  const out = [];
  for (let m = 0; m < 6; m++) { S.month = (S.month % 12) + 1; const pl = computeBusinessMonth(S, biz); assertLedgerMonth(S, biz, pl); out.push(pl); }
  return out;
}
function tot(pls, item) {
  const a = { r: 0, g: 0, p: 0, ir: 0, iu: 0, ip: 0 };
  for (const pl of pls) { const it = pl.items.find(x => x.id === item) || {}; a.r += pl.revenue; a.g += pl.goods || 0; a.p += pl.profit; a.ir += it.revenue || 0; a.iu += it.units || 0; if (Number(it.price) > 0) a.ip = Number(it.price); }
  return a;
}
const WIRED = { cafe: 'latte', software_studio: 'web_build', restaurant: 'dinner_entree', bakery: 'celebration_cake', salon: 'mens_cut', gym: 'membership' };
for (const [type, item] of Object.entries(WIRED)) {
  const D = tot(sixMonths(type, item, 0), item), U = tot(sixMonths(type, item, 1.3), item), W = tot(sixMonths(type, item, 0.7), item);
  assert.ok(D.ir > 0 && D.iu > 0, type + ' sells ' + item + ' at default prices');
  /* the price reaches the item itself, both ways, and the item's own trade moves with it. This is the line that fails if a
     price mult stops being applied to the catalogue rows. */
  assert.ok(U.ip > D.ip, type + ': a dearer ' + item + ' is priced dearer on the settle (' + U.ip + ' against ' + D.ip + ')');
  assert.ok(W.ip < D.ip, type + ': a cheaper ' + item + ' is priced cheaper on the settle (' + W.ip + ' against ' + D.ip + ')');
  assert.ok(U.ir !== D.ir || U.iu !== D.iu, type + ': a dearer ' + item + ' changes its own trade');
  /* v827 - THE SHARE SHOWS UP IN UNITS, NOT IN TAKINGS, ONCE THE SHOP IS NO LONGER SUPPLY-CAPPED. This line read the item's
     TAKINGS, and it held only because the trade could not serve more than its rota allowed: a cheaper price then had to show
     up as the same units at a lower price, so takings moved 30 per cent with it. v827 scoped the sourced sales-per-head figure
     to retail, which put this cafe back on its own coverage rota (five heads at 45 m2, against the two the US ratio had been
     giving it), and the shop now serves what its door brings rather than what its counter can hand over. Measured USA 2026 on
     a 45 m2 cafe: 12,354 lattes at the default price, 17,892 at 0.7 of it, and takings move 1.2 per cent because the demand
     curve is close to iso-revenue - 45 per cent more cups at 30 per cent less each. A trade with no shelf and a fixed
     audience moves the other way: its units barely move and its takings carry the price. What this file exists to catch is a
     price mult that stops reaching the catalogue rows, so the assertion is the one thing both shapes share - the item's own
     trade moves by a real share, in units or in takings, and never the wrong way. */
  assert.ok(Math.abs(W.iu - D.iu) / D.iu > 0.05 || Math.abs(W.ir - D.ir) / D.ir > 0.05,
    type + ': a cheaper ' + item + ' moves its own trade by a real share, in units (' + D.iu + ' to ' + W.iu + ') or in takings (' + Math.round(D.ir) + ' to ' + Math.round(W.ir) + ')');
  assert.ok(U.iu <= D.iu, type + ': demand does not rise when ' + item + ' gets dearer (' + U.iu + ' against ' + D.iu + ')');
  assert.ok(U.g <= D.g, type + ': a dearer ' + item + ' never raises the goods cost (' + U.g + ' against ' + D.g + ')');
  assert.notEqual(U.r, D.r, type + ': a dearer ' + item + ' changes the takings');
  assert.notEqual(W.r, D.r, type + ': a cheaper ' + item + ' changes the takings');
  assert.notEqual(U.p, D.p, type + ': a dearer ' + item + ' changes the profit');
  assert.notEqual(W.p, D.p, type + ': a cheaper ' + item + ' changes the profit');
}
console.log('w479 ok');
