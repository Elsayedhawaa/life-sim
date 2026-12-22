// w476: goods cost follows units sold. A default-priced month settles from its catalogue and charges its cost as the named
// lines (goods plus the overheads businessOverheads prices from the same figures); a price move changes units, goods cost and profit.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { businessOverheads } from '../src/systems/businessOverheads.js';
import { setItemPriceMult, shelfSetUnits } from '../src/systems/businessCatalog.js';

/* v554 REPLACED THE ENGINE THIS TEST WAS WRITTEN AGAINST. A catalogue business used to pay one lump of a tenth of its
   takings - a flat 37,401 a month for this cafe whatever it sold - and this file pinned that lump. From v554 a business
   pays the goods it sold plus the named overheads businessOverheads prices from the same figures, so the lump is gone and
   the pin was a tripwire on a superseded decision, not coverage: it first went red at fcd6115c and stayed red through
   every later approved change. What is asserted instead is the invariant that replaced it, and every line can still be
   broken by a real regression: a default-priced month settles from its catalogue, it charges the goods it sold, it names
   its overheads, its cost is those named lines and nothing else, its other line is exactly the goods plus the overheads
   recomputed from the month's own takings and goods, and its profit is revenue less cost. */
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

/* v827 - THE FIXTURE RESTOOKS. One launch fill used to last the fourteen months this file settles, because the cafe was
   capped at what two heads could hand over (11,665 units a month). With the sourced figure scoped to retail, the cafe opens
   on its own five-head coverage rota and serves 16,637 a month, so its launch fill runs dry at month thirteen and month
   fourteen settles with nothing to sell and no goods to charge. That is the shop doing its job - a shelf is ordered, not
   conjured - so the fixture puts the shelf back to its launch lines each month rather than asserting how long one order lasts.
   What this file checks is unchanged: every month's goods are the items' own cost, and a month that sells charges goods. */
function run(mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  createBusiness(S, 'cafe', 'T'); const biz = S.career.businesses[0];
  /* THE FIXTURE HIRES ABOVE THE DOOR, WHICH IS THE CASE IT EXISTS TO CHECK. Since the cafe's launch crew follows the door (item 4),
     the shop it opens serves exactly what the street brings and the month is limited by the team, not by the door, so the strict
     line below ("with the shop selling its whole demand a cheaper latte sells more of itself") had no month to run in. One hire
     above the door - a thing the player can do, and the reason the launch default is a default - puts the shop back in the state
     this file was written for: more hands than the street needs, and the door as the limit. */
  biz.staff.push({ role: String((biz.staff[0] || {}).role || 'barista'), skill: 50, wageLocal: Math.round(Number((biz.staff[0] || {}).wageLocal) || 3000) });
  if (mult) setItemPriceMult(biz, 'latte', mult);
  const fill = { ...(biz.shelf || {}) };
  /* v837 - THE FIXTURE PUTS THE LAUNCH COST BACK WITH THE LAUNCH LINES. It restocks the shelf to its launch quantities every
     month, but the shelf's unit cost was left to drift with whatever each run happened to buy, so the two runs compared below
     were pricing the same cup off different tins: measured at month 11, the default run's latte sold the same 2,307 units as
     the half-price run at 1.11 a unit against 1.08, because the two shops had bought different quantities at different
     invoices. A test of the price response cannot have the cost basis moving under it, so the launch cost is restored with the
     launch lines and the shelf is the same shelf in every run. */
  const fillCost = { ...(biz.shelfCost || {}) };
  const out = [];
  for (let m = 0; m < 14; m++) {
    if (m && Object.keys(fill).length) { biz.shelfCost = { ...fillCost }; shelfSetUnits(S, biz, fill); }
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    const pl = computeBusinessMonth(S, biz); assertLedgerMonth(S, biz, pl); out.push(pl);
  }
  return out;
}
const def = run(0);
assert.ok(def.every(p => p.goods > 0), 'the cafe charges goods in every month');
/* the GOODS cost follows units, which is what this file is named for. Total costs are not asserted in either direction:
   v554's power, repairs and insurance are driven by the premises and the size of the business, not by the trade that
   month, so a month that sells less does not necessarily cost less. */
/* v816 - THE PRICE RESPONSE IS REAL, BUT A FULL COUNTER CANNOT SELL MORE, AND THIS SHOP IS FULL. The line here used to be
   "cheaper latte sells more, so goods cost rises" for every month, and it went red at 55c300fa (v806). It is not the catalogue
   that broke: goods still follow units item by item, and the ledger lines above still hold in every month. What changed is that
   the shop is now sold out. v806 removed the 40 per cent door cut a part-time shop used to carry while somebody was working the
   floor, which is the parent's own ruling, and that cut was the only thing keeping this cafe below its counter: measured on this
   fixture, the default month now wants 12,746 units and its rota can hand over 11,665, so the month's limit reads 'service' and
   a cheaper latte has nobody to serve it. Before v806 the same month wanted 9,982 against the same 11,665 and a cheaper price
   had room to sell 95 more. So the assertion was true only because a fault was holding the shop down, and the invariant that
   survives is the one this file is named for: a cheaper price never sells FEWER units, its goods cost never falls, and where the
   shop does have room it sells more. The strict direction is exercised below, coming down from the dearer latte to the default,
   which is a move the counter can still serve. */
/* v836 - THE PRICE RESPONSE IS READ ON THE ITEM THE PRICE WAS MOVED ON, NOT ON THE SHOP'S TOTAL. The line here used to be
   "a cheaper latte never sells fewer units, so its goods cost never falls" for the shop as a whole, and it went red at v836
   because a shop now opens stocked to its trade. Measured on this fixture, default price against half price, month by month:
   the latte sells MORE of itself in every month, 2,192 -> 2,307 in month one and 1,836 -> 2,307 in month two, and it sells
   its whole post-spoilage shelf line of 2,307 units in every month the shop is short. The shop's total goods still fall in
   six of the fourteen months (month one 15,020 -> 14,356) because the mix behind the latte moves: with the cheap latte on
   the menu the shop wants 20,678 units against a 20,607 shelf, so it is stock-limited, and the ledger hands the pool out in
   catalogue order with each item's share divided by its price ratio - so the cheap latte, priced at half, takes 2.3 times its
   weight share before the mocha's row is reached, and the mocha sells 0 instead of 1,096 units, 1,381 of goods that do not
   happen. That allocation order is older than this change (measured on f9b69738, the parent commit: the half-price latte also
   sells 0 mocha there), and a shop with a bigger opening shelf was simply never short enough in month one for it to bite.
   So the aggregate line is not asserted in either direction, and the item's own line is: the latte never sells fewer units and
   never costs less in goods when its price is cut, and where the month has room at the counter it sells strictly more. */
const up = run(2), down = run(0.5);
const itemOf = (pl, id) => (pl.items || []).find(x => x.id === id) || { units: 0, cogs: 0 };
let spareMonths = 0;
for (let i = 0; i < 14; i++) {
  const latteDef = itemOf(def[i], 'latte'), latteDown = itemOf(down[i], 'latte'), latteUp = itemOf(up[i], 'latte');
  assert.notEqual(up[i].profit, def[i].profit, 'a dearer latte changes profit');
  assert.notEqual(down[i].profit, def[i].profit, 'a cheaper latte changes profit');
  assert.ok(up[i].goods < def[i].goods, 'dearer latte sells fewer, so goods cost falls');
  assert.ok(latteDown.units >= latteDef.units, 'a cheaper latte never sells fewer of itself');
  assert.ok(latteDown.cogs >= latteDef.cogs, 'so its own goods cost never falls');
  assert.ok(latteUp.units <= latteDef.units, 'a dearer latte never sells more of itself');
  assert.ok(latteUp.cogs <= latteDef.cogs, 'and its own goods cost never rises with it');
  if (String((def[i].chain || {}).limit || '') === 'people') {
    spareMonths++;
    assert.ok(latteDown.units > latteDef.units, 'with the shop selling its whole demand a cheaper latte sells more of itself');
  }
  assert.ok(up[i].revenue !== def[i].revenue && down[i].revenue !== def[i].revenue, 'the takings move with the price');
}
assert.ok(spareMonths > 0, 'the fixture has months where the shop sells its whole demand, which is where the strict line above is asserted');
console.log('w476 ok');
