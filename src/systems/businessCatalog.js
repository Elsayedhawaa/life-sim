import { robberyRisk } from './businessSafety.js';
import { supplierPriceMult, businessQualityMult, supplierOptions, chosenSupplier, inputForItem } from './businessSuppliers.js';
/* v473 step 2: settlement from the product catalogue (cafe and software_studio only).
   The monthly revenue of those two ventures is the sum of items sold x price.
   Nothing else about the month changes: the old chain (volatility wave, repeat rate, staff quality, morale,
   premises, buffs, unmanaged slide) still produces one number, and that number becomes the demand index.
   units(item) = baselineUnits x demandIndex x priceMult^elasticity, revenue(item) = units x price.
   At default prices the sum equals the old revenue, so a saved business does not jump; moving an item's price
   changes its units by the item's elasticity. Local prices come from the USD 2026 catalogue through the game's
   own USD-price conversion (eraUsdCost: the country's cost of living, its exchange rate and the year's price level),
   passed in as localOf, so an espresso costs what it plausibly cost in that country and year.
   Seasonality is 1 (the old model has none). Costs are untouched: per-item cost of goods is reported for
   the Products card, not charged a second time.
   Capacity: the prep minutes the month needs against the hours of the staff in each item's role plus the owner's own hours. A
   shortfall is reported with the role's name. It informs; it does not cut revenue, so existing saves keep their numbers. */
import { unitCostOf, getVentureCatalog as getCatalogData, stockCatalogIdFor } from '../data/ventureCatalog.js';
import { walletMove, recordJournal } from '../core/schema.js';
/* v478: a catalogue can exist as data before settlement and the card are wired to it. Only these ventures settle from their catalogue. */
/* THE SPLIT: A TRADE WHOSE STOCK IS COUNTABLE IS CATALOGUED, AND THE STOCK SHARE IS ONLY FOR STOCK THAT CANNOT BE
   ITEMISED. Parent ruling, 5 Dec 2026, adopting the goods line's own rule. A trade in this list sells items: its month is
   priced from the item lines, and its goods line is those items' own unit costs. A trade outside it pays its stock at
   ventureCatalog.stockShareFor - a share of its takings - which is only right where the stock is loose and cannot be
   counted: the market stall's produce, sold by the kilo. Whether a trade is here used to follow the order someone
   catalogued it in; it now follows that rule. */
export const WIRED_CATALOG_VENTURE_IDS = ['cafe', 'software_studio', 'restaurant', 'bakery', 'salon', 'gym', 'retail', 'retail_shop', 'bookstore', 'roastery_chain'];
/* v557: a roastery is a cafe that roasts. It carries the cafe's product list (drinks and pastries) so the owner can
   build and price a product list at all; before this the Products tab of a roastery had no catalogue to render and
   printed an empty list with no way to add anything. */
const CATALOG_ALIAS = { roastery_chain: 'cafe' };
/* v879 - THE CATALOGUE ID RESOLVES THROUGH THE ONE RESOLVER. CATALOG_ALIAS knew only roastery_chain, so getVentureCatalog
   ('retail_shop') asked for a catalogue named retail_shop, found none, and returned null - and the month, the launch card and
   every other reader quietly took the legacy estimate instead. That is the fallback this commit is about: a trade that settles
   from its catalogue by settlesFromCatalog's own answer, priced by an estimate because the data lookup used a second, shorter
   alias table. stockCatalogIdFor is the resolver the catalogue, the stock share and the footfall test already use (v875), so
   the alias lives in one place and retail_shop reaches its catalogue. */
export function catalogVentureId(typeId) { return CATALOG_ALIAS[typeId] || stockCatalogIdFor(typeId) || typeId; }
const getVentureCatalog = id => { const v = catalogVentureId(id); return WIRED_CATALOG_VENTURE_IDS.includes(v) ? getCatalogData(v) : null; };
import { formatMoney, aboutMoney } from '../data/countries.js';
import { BAD_BATCH } from '../data/shopMishaps.js';
import { eraUsdCost, eraUsdPrice, convertCurrency } from '../data/economy.js';
import { settleItemLedger } from './companyItemLedger.js';
import { recipeValueFactor } from './companyRecipes.js';
import { demandChain, chainLimit, SERVICE, itemsPerPerson, anchoredDoor, CONVERSION } from './companyDemandChain.js';
import { ownerHoursForBusiness, hoursNeededForMode, ownerRotaMinutes } from './businessCapacity.js';
import { anchorCeilingRatio } from '../data/ventureCatalog.js';
import { footfallBandFor } from '../data/footfallBands.js';
import { anchoredShopMonthlyDemand } from '../data/ventureCatalog.js';
import { catalogLocalPrice, catalogPriceLocal } from './catalogPrice.js';

/* Weak10-B: ONE OWNER for premium/value positioning. The run-op quote
   (businessEngine), the non-catalogue month's revenue/cost multipliers
   and the catalogue month's wanted units all read this table, so the
   promised effect is the charged effect. Modelled figures, not a
   sourced elasticity: premium is dearer, better-presented trade that
   takes up to 9% more money where counter and shelf can serve it, at
   3% more other costs, and repeat customers drift away monthly
   (businessMonthly); value is the mirror. Before this, a catalogue
   shop (cafe, bakery, salon...) never saw the 9%: its takings come
   from the door chain, which read neither pricingDir nor the revenue
   multiplier it fed, while the +3% costs and the repeat erosion
   landed in full — premium trailed doing nothing in every country
   the weak9-E probe settled (Egypt -0.059x capital in a year). */
export const PRICING_POSITIONING = {
  premium: { dir: 1, revMult: 1.09, costMult: 1.03 },
  value: { dir: -1, revMult: 0.93, costMult: 0.97 },
};
export function pricingPositioningFor(biz) {
  const dir = Number(biz?.buffs?.pricingDir || 0);
  return dir === 1 ? PRICING_POSITIONING.premium : dir === -1 ? PRICING_POSITIONING.value : null;
}
export const CATALOG_MIN_PRICE_MULT = 0.5;
export const CATALOG_MAX_PRICE_MULT = 2;
/* v594 - ONE HOURS FIGURE FOR THE WHOLE SHOP. This was 160 hours, four weeks of a month that is 4.345 weeks long, so the
   cap and the rota counted different hours and printed different per-person figures for the same shop: 3,200 a head on
   the cap against 3,460 on the rota. The cap now reads the chain's own paid month, so cap, rota and hire row are one
   arithmetic: heads x minutesPerMonth / minutes an item. */
const STAFF_MINUTES_PER_MONTH = SERVICE.minutesPerMonth;

/* v635 - ONE OWNER FOR THE MINUTES AN ITEM TAKES. The settle read a flat SERVICE.minutesPerPoint (3 minutes) for every
   item (v560) while the launch rota (launchRotaCapacity) read each item's own prepMinutes, so one salon was two shops: the
   rota said a stylist does about 209 services a month and the settle sold 6,094 of them with five people. Both now read
   this one function. An item's own prepMinutes when the catalogue gives one, SERVICE.minutesPerPoint only for an item with
   none. DESIGN ESTIMATE, not a measured figure: prepMinutes in ventureCatalog.js are the game's estimate of how long the
   work takes one person (a cut about 50 minutes on average, a personal training session 60, a plate 4 to 15), written
   by the designer, with no survey behind them. */
export function itemLoadMinutes(item) {
  const own = Number(item && item.prepMinutes);
  return Math.max(0.01, own > 0 ? own : SERVICE.minutesPerPoint);
}
const WEEKS_PER_MONTH = 4.345;

export function hasCatalog(typeId) { return !!getVentureCatalog(typeId); }
/* the lines a shop sells, for a caller that needs to size a shelf without settling a month */
export function catalogItemIds(typeId) { const vc = getVentureCatalog(catalogVentureId(typeId)); return vc && Array.isArray(vc.items) ? vc.items.map(i => i.id) : []; }
/* v566 - SPOILAGE ON A SHOP'S OWN SHELF. The game already carries two figures and neither is sourced: the food
   catalogue's 15% (catalogSpoilage, for enterprise companies) and the overheads model's 4%, which the code itself
   labels an assumption. A cafe and a roastery are food, so they take the food figure the game already uses, and the
   card says it is an estimate. No new number is invented here. */
export const SHELF_SPOILAGE_FOOD = 0.15;
export function shelfSpoilageRate(typeId) { return usesFoodDrinkLevel(typeId) ? SHELF_SPOILAGE_FOOD : 0; }
/* v567 - OPENING STOCK, ONCE. Every shop that predates the shelf opens with nothing on it, so the first month after
   the shelf ships would sell nothing and read stock as its limiter: a coffee business dead on load, with no warning
   before he arrived. The first month a shop is seen with no shelf at all, it is given one month of its own recent trade
   on every line it sells, as opening stock: given, not charged, because he never ordered it and it is the game that
   changed the rules under him. The journal says so once. */
export function seedShelfIfNeeded(S, biz, sample) {
  if (!biz || biz.shelfSeeded) return false;
  if (biz.shelf && Object.keys(biz.shelf).length) { biz.shelfSeeded = true; return false; }
  const vc = getVentureCatalog(catalogVentureId(biz.typeId));
  if (!vc || !Array.isArray(vc.items) || !vc.items.length) return false;
  const last = biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL.items : [];
  /* THE TRADE THAT MATTERS IS THE ONE THE SHOP DOES NOW, not the one it did under the old rules: last month's units were
     counted without a shelf, and they are a fraction of what the door chain asks for. Where the engine can price this
     month, it is asked first, and the seed is sized from the units it would sell with nothing in the way. */
  let thisMonth = null;
  try { thisMonth = typeof sample === 'function' ? sample() : null; } catch (_) { thisMonth = null; }
  const shelf = {};
  let total = 0;
  for (const line of vc.items) {
    const sold = last.find(x => x.id === line.id);
    const monthUnits = Math.max(Number(line.baselineUnitsPerMonth) || 0, Number(sold && sold.units) || 0, Number(thisMonth && thisMonth[line.id]) || 0);
    /* a month of trade, plus what spoils before it sells, so the opening month is not short on day one */
    const keep = Math.max(0.01, 1 - shelfSpoilageRate(biz.typeId));
    const units = Math.ceil((monthUnits * 1.5) / keep);
    if (units > 0) { shelf[line.id] = units; total += units; }
  }
  if (!total) return false;
  shelfSetUnits(S, biz, shelf);
  biz.shelfSeeded = true;
  recordJournal(S, `${biz.name}: opening stock arrived, ${total} units across ${Object.keys(shelf).length} lines, about six weeks of its own trade. Nothing was charged. Stock is bought from the Products tab from now on.`, 'business');
  return true;
}

/* v572 - WHAT AN EMPTY SHELF COSTS HIM, IN ONE PLACE. Overview and Products both warn about it, and two screens must not
   price the same empty shelf at two different figures: the month a month of his trade is worth, from the last settled
   month, or the venture's own expectation when there is no month yet. */
export function emptyShelfMonth(S, biz) {
  const ids = Object.keys((biz && biz.shelf) || {});
  const held = ids.reduce((n, k) => n + (Number(biz.shelf[k]) || 0), 0);
  const worth = Math.round(Number(biz && biz.lastPL && biz.lastPL.revenue) || 0) || Math.round(Number(biz && biz.monthlyRev) || 0);
  return { empty: ids.length > 0 && held === 0, held, worth };
}

/* v572 - A NEW SHOP BUYS ITS FIRST STOCK. The free opening shelf stays for shops that existed before the shelf system
   (seedShelfIfNeeded above), but a shop launched now starts with a month of its own expected trade on the shelf and pays
   for it out of the launch money. Nothing is given: a shop that opens empty sells nothing and reads stock as its limiter
   in its first month, which is the bug this closes. Sized on the venture's own baseline trade, priced at each line's own
   unit cost, so the launch card can show the amount before he commits. */
export function openingStockPlan(S, bizOrTypeId, opts = {}) {
  const typeId = typeof bizOrTypeId === 'string' ? bizOrTypeId : (bizOrTypeId && bizOrTypeId.typeId);
  /* v613 - the opening order is charged at the house the shop buys from, when the caller knows which business it is */
  const bizRef = (bizOrTypeId && typeof bizOrTypeId === 'object') ? bizOrTypeId : null;
  const vc = getVentureCatalog(catalogVentureId(typeId));
  if (!vc || !Array.isArray(vc.items) || !vc.items.length) return { ok: false, units: 0, cost: 0, lines: {} };
  const keep = Math.max(0.01, 1 - shelfSpoilageRate(typeId));
  const lines = {};
  let units = 0, cost = 0;
  /* the rota's own month, shared across the lines by the catalogue's own weights, when the caller knows it */
  const rotaUnits = Math.max(0, Number(opts.unitsPerMonth) || 0);
  /* v836 - HOW MANY MONTHS OF TRADE THE SHELF IT OPENS WITH HAS TO CARRY. Six weeks was the convention for a shop's first
     stock, but a shop's own standing order keeps SHOP_COVER_TARGET_DAYS = 31, so a launch that opens on six weeks opens with
     half a month more than any month after it, and a food trade spoils that half month every month until it clears: measured
     on q6c f9b69738, Egypt, the 45 m2 restaurant went 2,291 -> 3,220 units of opening shelf, spoilage 10,883 -> 15,260 and net
     48,058 -> 44,775. A caller that wants month one to open with exactly what month two would keep passes coverMonths = 1. */
  const coverMonths = Math.max(0.1, Number(opts.coverMonths) || 1.5);
  const wsum = vc.items.reduce((a, i2) => a + Math.max(0.01, Number(i2.baselineUnitsPerMonth) || 1), 0) || 1;
  for (const line of vc.items) {
    const monthUnits = rotaUnits > 0
      ? rotaUnits * (Math.max(0.01, Number(line.baselineUnitsPerMonth) || 1) / wsum)
      : Number(line.baselineUnitsPerMonth) || 0;
    const n = Math.ceil((monthUnits * coverMonths) / keep);
    if (!(n > 0)) continue;
    lines[line.id] = n;
    units += n;
    cost += n * (Number(localPrice0(S, unitCostOf(line, bizRef), typeId, bizRef)) || 0) * (bizRef ? supplierPriceMult(bizRef, line.id) : 1);
  }
  return { ok: units > 0, units, cost: Math.round(cost), lines };
}

/* Buy days of cover for one line, at that line's own unit cost, and say what it costs before it is committed. The shop
   pays from the household cash it already pays wages from; nothing here is free. */
export function shelfOrderQuote(S, biz, itemId, days) {
  const vc = getVentureCatalog(catalogVentureId(biz.typeId));
  const line = vc && vc.items.find(i => i.id === itemId);
  if (!line) return { ok: false, msg: 'No such line on this menu.' };
  const last = biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL.items.find(x => x.id === itemId) : null;
  const perDay = last && Number(last.units) > 0 ? Number(last.units) / 30.4 : Number(line.baselineUnitsPerMonth || 0) / 30.4;
  /* cover means cover: a share of what he buys spoils before it sells, so the order carries that much more */
  const keep = Math.max(0.01, 1 - shelfSpoilageRate(biz.typeId));
  const units = Math.max(1, Math.ceil((perDay * Math.max(1, Number(days) || 1)) / keep));
  /* v613 - the order is charged at the house he buys from */
  const unitCost = Math.round((Number(localPrice0(S, unitCostOf(line, biz), biz.typeId, biz)) || 0) * supplierPriceMult(biz, itemId) * 100) / 100;
  const cost = Math.round(units * unitCost);
  const onShelf = Math.max(0, Number((biz.shelf || {})[itemId]) || 0);
  return { ok: true, units, cost, unitCost, days: Math.max(1, Number(days) || 1), onShelf,
    coverDays: shelfCoverDays(onShelf + units, perDay * 30.4) };
}
export function shelfOrder(S, biz, itemId, days) {
  const q = shelfOrderQuote(S, biz, itemId, days);
  if (!q.ok) return q;
  if ((Number(S.money.cash) || 0) < q.cost) return { ok: false, msg: `The order costs ${q.cost} and the household holds ${Math.round(S.money.cash || 0)}.` };
  walletMove(S, -q.cost, `${biz.name}: ${days} days of stock`, 'business');
  shelfAddStock(S, biz, itemId, q.units, q.unitCost);
  recordJournal(S, `${biz.name}: ordered ${q.units} units of stock for ${formatMoney(q.cost, S.country)}, ${q.days} days of cover.`, 'money');
  return { ok: true, msg: `Ordered ${q.units} units for ${formatMoney(q.cost, S.country)}. ${q.days} days of cover.` };
}
/* v574 - A SHOP BUYS ITS OWN STOCK. A shop that sells coffee and never buys beans is a missing feature, not a mechanic:
   the month sells only what is on the shelf, and the only order path was the player buying days of cover by hand, so a
   shop he paid for emptied its opening stock and starved while it had money. This is the shop's own order, out of its own
   money, sized to keep COVER_TARGET_DAYS of trade on the shelf at the rate it last sold. The per-item arithmetic is the
   same as shelfOrderQuote: a share of what it buys spoils before it sells, so the order carries that much more.
   The Products tab order buttons stay: this is the standing order a shop places for itself, and a hand order is added on
   top of it, never overruled by it. */
/* A MONTH'S TRADE PLUS A FORTNIGHT ON THE SHELF. Thirty days is exactly one month's trade, so a shop ordering monthly would
   end every month on an empty shelf and any month that ran hot would sell nothing: on his own save that is what made the
   Manchester shop halve to 6,855 and double back to 15,953 month after month. Forty-five days leaves the fortnight of
   cushion a real counter keeps, and the month still sells only what is on the shelf. */
/* v560 - SIX WEEKS OF COVER WAS SIX WEEKS OF WASTE. A shop bought forty-five days of stock for a rota the service cap then
   restricted, so it expired what it was never allowed to sell: 8% of takings in spoilage. Twenty-one days of cover is what
   a counter carries, and it is an assumption with nothing measured behind it. */
/* v578 - TWENTY-ONE DAYS IS LESS THAN A MONTH, SO THE SHELF COULD NOT SERVE A MONTH. The month sells only what is on the
   shelf, so a twenty-one day shelf sells sixty-nine of every hundred items the shop could hand over, and the next order was
   priced off the month that had just shrunk: on his save a shop went 6,080 units, 4,205, 2,908, 2,013 while its takings fell
   16,953, 11,727, 8,109, 5,615, and no trade could stop it. The target is now the month the shelf has to cover. The spoilage
   divisor in shopRestockQuote still buys the extra units that will spoil, so this is a month of trade, not a month of waste. */
export const SHOP_COVER_TARGET_DAYS = 31;
export const SHOP_COVER_WARN_DAYS = 7;
/* v850 - ONE COVER FOR THE SHELF, FORTY-FIVE DAYS, OPENING AND STANDING. Parent ruling, 7 Dec 2026. A shop opened on more cover
   than it ever restocked to, so its first month was its best and every month after it fell off a cliff: measured on Egypt Cairo
   2026 retail in the 750 m2 Large shop, Nasr City, the shelf held 159,377 units when it opened, 81,069 at the start of month
   four and 138,080 at month five, while what its street wanted ran 135,405 to 165,438 units. The standing order kept thirty-two
   days (SHOP_COVER_TARGET_DAYS + 1) and the launch's own measured shelf was cut to the same thirty-two days by v836, so the shop
   sold out, read "limit stock" month after month, and could never get back to a full month's trade. Forty-five days is the
   cover the opening shelf was always meant to carry (openingStockPlan's own default of 1.5 months), and both now read it from
   this one constant, so a shop opens on what it will keep. THE HONEST LIMIT, documented and not fixed here: what a street wants
   is read off what the shop sold, so a month the shelf limited still lowers what the next order aims at; that feedback is a
   demand-model change and is not in this commit. */
/* v830 - THIRTY-EIGHT DAYS, THE LOWEST COVER THAT DOES NOT BIND. With spoilage falling only on stock above a month's own
demand, a shorter cover stops the shelf rotting but starts to starve it: measured on his roastery at 31 days the shelf binds
and the shop loses about 1,200 units a month in sales, at 38 days it does not bind and the write-off falls by about a sixth,
and at 41 days the write-off climbs again. Thirty-eight is where the shelf carries a month's trade and the surplus that rots,
and no more. */
export const SHOP_STANDING_ORDER_DAYS = 38;
export function shopRestockQuote(S, biz, targetDays = SHOP_COVER_TARGET_DAYS, monthItems = null) {
  const cat = getVentureCatalog(biz && biz.typeId);
  if (!cat || !Array.isArray(cat.items) || !cat.items.length) return { ok: false, lines: [], units: 0, cost: 0 };
  /* the rate it has just sold at, not the rate of the month before: the month that has this moment settled is the one that
     says what the next month's shelf has to cover */
  const last = Array.isArray(monthItems) ? monthItems : (biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL.items : []);
  const keep = Math.max(0.01, 1 - shelfSpoilageRate(biz.typeId));
  const lines = [];
  for (const line of cat.items) {
    const sold = last.find(x => x.id === line.id);
    const units = sold ? Number(sold.units) || 0 : 0;
    if (!(units > 0)) continue;
    const perDay = units / 30.4;
    const onShelf = Math.max(0, Number((biz.shelf || {})[line.id]) || 0);
    const cover = onShelf / perDay;
    if (cover >= targetDays) continue;
    /* v830 - THE ORDER IS WHAT THE DOOR SELLS, NOT WHAT IT SELLS PLUS WHAT IT EXPECTS TO ROT. The divisor bought extra cover
for the spoilage rate, so every month the shelf came back fuller than the shop could sell and rotted down to the same
place, and the shelf grew month on month. The order now covers the target days at the rate the shop sold, less what is
already on the shelf, and buys nothing when the shelf already covers it. */
    const want = Math.max(0, Math.ceil(perDay * targetDays) - onShelf);
    if (!(want > 0)) continue;
    /* v613 - the shop's own standing order is charged at the house it buys from */
    const unitCost = Math.round((Number(localPrice0(S, unitCostOf(line, biz), biz.typeId, biz)) || 0) * supplierPriceMult(biz, line.id) * 100) / 100;
    lines.push({ id: line.id, name: line.label, units: want, cost: Math.round(want * unitCost), unitCost });
  }
  const units = lines.reduce((n, l) => n + l.units, 0);
  const cost = lines.reduce((n, l) => n + l.cost, 0);
  return { ok: lines.length > 0, lines, units, cost, targetDays };
}
/* What the shop can pay out of its own money: the capital it was opened with plus what it has kept. Not his household cash:
   a business that reaches into his pocket to stock itself hides the only pressure it has. */
export function shopOwnMoney(biz) {
  return Math.max(0, Math.round((Number(biz && biz.capitalInvested) || 0) + (Number(biz && biz.retainedEarnings) || 0)));
}
/* Days of cover the shelf holds at last month's rate, for the warning when the order cannot be paid for. */
export function shopShelfCoverDays(biz, monthItems = null) {
  const cat = getVentureCatalog(biz && biz.typeId);
  const last = Array.isArray(monthItems) ? monthItems : (biz && biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL.items : []);
  let worst = null;
  for (const line of (cat && cat.items) || []) {
    const sold = last.find(x => x.id === line.id);
    const units = sold ? Number(sold.units) || 0 : 0;
    if (!(units > 0)) continue;
    const perDay = units / 30.4;
    const onShelf = Math.max(0, Number((biz.shelf || {})[line.id]) || 0);
    const cover = onShelf / perDay;
    worst = worst === null ? cover : Math.min(worst, cover);
  }
  return worst;
}
/* v575 - WHAT IS ON THE SHELF IS THE SHOP'S MONEY, AT WHAT IT COST. A shop's money is its cash plus its stock at unit
   cost: buying stock moves money from one to the other and changes nothing, selling moves stock into goods sold against
   takings, and spoiling writes stock off. Read any other way the shop pays for the same beans twice, once when it buys
   them and again when it sells them. */
/* v612 - WHAT IS ON THE SHELF COST WHAT IT COST WHEN IT WAS BOUGHT. The shelf kept units and nothing else, so the month
   valued it at today's invoice: the moment the catalogue price moved, every unit already in the tin was re-priced, and the
   goods line moved with it. On his roastery that is a real month, not a rounding: the item prices went up a quarter in the
   same release. The shelf now keeps the cost of a unit beside the units, and a delivery is blended into what is already
   there, which is how a counter really prices a cup: the average of what is in the tin, not the price on the last invoice.
   Every path that puts units on the shelf comes through shelfAddStock or shelfSetUnits, so the two figures cannot drift. */
export function shelfCosts(biz) { return (biz && biz.shelfCost && typeof biz.shelfCost === 'object') ? biz.shelfCost : {}; }
/* What one unit of this line costs the shop: what the shelf paid for it, or today's invoice when it has never held any. */
export function shelfUnitCost(S, biz, itemId) {
  const held = Number(shelfCosts(biz)[itemId]);
  if (Number.isFinite(held) && held > 0) return held;
  const cat = getVentureCatalog(biz && biz.typeId);
  const line = cat && Array.isArray(cat.items) ? cat.items.find(i => i.id === itemId) : null;
  if (!line) return 0;
  /* v613 - what he would pay to buy one today, from the house he buys from: the catalogue invoice times that supplier's price */
  /* v694 - AND IN THE SHOP'S OWN MONEY. The four places that price stock - the opening order, a hand order, the shop's
     standing order and this fallback - all read localPrice0 with the trade's typeId and no business, so the conversion
     stopped at the HOUSEHOLD's country. The month prices the items it sells with catalogPriceLocal, which converts into the
     business's own country and then its book. For a shop whose money is not the household's the two are different money: a
     British cafe kept by an Egyptian player bought its beans at 6.02 EGP a unit and sold the cup at 2.71 GBP, so its goods
     line read 3.5 times its takings, and the same cafe the other way round bought at 0.40 GBP and sold at 6.02 EGP and its
     goods line fell to 0.02 of takings. One converter, the month's own, on both sides of the shelf. */
  return Math.max(0, (Number(localPrice0(S, unitCostOf(line, biz), biz && biz.typeId, biz)) || 0) * supplierPriceMult(biz, itemId));
}
/* Stock goes on the shelf here and nowhere else: a hand order, the shop's own standing order, the opening stock, the month's
   put-back and the migration all come through this one call, so a line can never hold units whose cost nobody knows. */
export function shelfAddStock(S, biz, itemId, units, unitCost) {
  const add = Math.round(Math.max(0, Number(units) || 0));
  if (!biz || !itemId || !(add > 0)) return 0;
  biz.shelf = biz.shelf || {};
  biz.shelfCost = Object.assign({}, shelfCosts(biz));
  const have = Math.max(0, Number(biz.shelf[itemId]) || 0);
  const haveCost = Number(biz.shelfCost[itemId]) || 0;
  const paid = Math.max(0, Number(unitCost) || 0) || shelfUnitCost(S, biz, itemId);
  biz.shelf[itemId] = have + add;
  biz.shelfCost[itemId] = Math.round(((have * haveCost + add * paid) / (have + add)) * 100) / 100;
  return biz.shelf[itemId];
}
/* v837 - A SHOP THAT HAS A SHELF KEEPS IT WHEN THE SHELF IS EMPTY. The shelf's record used to keep only the lines with units
   on them, so when the last line sold out the record was deleted, and the month decides whether a shop has a shelf by asking
   whether its record has any line in it. A shop that had gone broke therefore stopped being a shelf shop from the next month:
   it sold its whole door out of nothing, charged goods per unit with no stock bought, reported no spoilage, read the limit
   as the street, and told the player nothing (shelfMonthFactsV784 saw no short shelf because nothing was limited by it).
   Measured on a clean 250 m2 retail shop in Egypt before this change: it opened empty at month 7 and sold 10,516 units that
   month, then 14,911 / 16,084 / 11,799 / 14,678 / 10,940, and the 750 m2 shop sold 31,083 to 46,229 a month from month 4.
   One rule now answers the question, here, and both the month and the write-back read it: a shop has a shelf if it has one
   on record or if it has ever held stock (shelfEverStocked), and a shop that has one keeps a line for every item in its
   catalogue, at zero when the item has run out. A shop that has never held stock is untouched, so a trade with no frontage
   still has no shelf to run out of. */
export function shopHasShelf(biz) {
  if (!biz || typeof biz !== 'object') return false;
  if (biz.shelfEverStocked) return true;
  return !!biz.shelf && Object.keys(biz.shelf).length > 0;
}
/* The shelf's units are replaced wholesale when a month has sold and spoiled what it sold: the average cost of what is left
   does not change, because a sale takes its own share of the average with it. Lines with no cost on record are valued at
   today's invoice, which is what the opening stock and the migration are. */
export function shelfSetUnits(S, biz, unitsById) {
  const next = {};
  const keepEmptyLines = shopHasShelf(biz);
  const wanted = Object.assign({}, unitsById || {});
  if (keepEmptyLines) {
    const cat = getVentureCatalog(biz && biz.typeId);
    if (cat && Array.isArray(cat.items)) for (const it of cat.items) if (!(it.id in wanted)) wanted[it.id] = 0;
  }
  for (const [id, n] of Object.entries(wanted)) {
    const u = Math.round(Math.max(0, Number(n) || 0));
    if (u > 0 || keepEmptyLines) next[id] = u;
  }
  if (Object.values(next).some(u => Number(u) > 0)) biz.shelfEverStocked = true;
  biz.shelf = next;
  const costs = {};
  for (const id of Object.keys(next)) {
    const held = Number(shelfCosts(biz)[id]) || 0;
    costs[id] = held > 0 ? held : shelfUnitCost(S, biz, id);
  }
  biz.shelfCost = costs;
  return next;
}
/* v612 - ONE MIGRATION, ONCE. A save that predates the stored cost has units and no cost beside them, so the first month
   it is seen values the whole shelf at today's invoice and marks the record, which is the honest reading: nobody knows what
   that stock was bought for. Idempotent by the flag, and by the fact that it only fills costs it cannot find. */
export function migrateShelfCosts(S, biz) {
  if (!biz || typeof biz !== 'object') return false;
  if (biz.shelfCostMigrated) return false;
  biz.shelfCostMigrated = true;
  if (!biz.shelf || !Object.keys(biz.shelf).length) { biz.shelfCost = Object.assign({}, shelfCosts(biz)); return false; }
  shelfSetUnits(S, biz, biz.shelf);
  return true;
}
export function shelfValueLocal(S, biz) {
  const cat = getVentureCatalog(biz && biz.typeId);
  if (!cat || !Array.isArray(cat.items)) return 0;
  let value = 0;
  for (const line of cat.items) {
    const units = Math.max(0, Number((biz.shelf || {})[line.id]) || 0);
    if (!units) continue;
    value += units * shelfUnitCost(S, biz, line.id);
  }
  return Math.round(value);
}
/* How long the shelf lasts at this month's trade, in days. */
export function shelfCoverDays(stockUnits, soldUnits) {
  const perDay = Math.max(0, Number(soldUnits) || 0) / 30.4;
  if (!(perDay > 0)) return null;
  return Math.max(0, Math.round((Math.max(0, Number(stockUnits) || 0) / perDay) * 10) / 10);
}
/* v557 - SHOWING A CATALOGUE IS NOT THE SAME AS SETTLING FROM IT. A roastery shows the cafe's item list so the owner can
   see what it sells, but its month is still the door-chain month; a price box on a list the month does not read is a
   lie. Only a venture whose own id is wired settles from its catalogue. */
export function settlesFromCatalog(typeId) { return WIRED_CATALOG_VENTURE_IDS.includes(String(typeId || '')); }
/* v557 - A ROASTERY SELLS WHAT A ROASTERY SELLS. It settles from the cafe's item list, and the people who make those
   items are the ones it hires: a chef makes the coffee and the food in a roastery, so an item that asks for a barista is
   served by the chef on the rota. Without this the roastery's chain reported zero service and sold nothing. */
const ITEM_ROLE_BY_TYPE = { roastery_chain: { barista: 'chef', waiter: 'chef' } };
export function itemRoleFor(typeId, role) {
  const map = ITEM_ROLE_BY_TYPE[typeId];
  return (map && map[String(role || '').toLowerCase()]) || String(role || '').toLowerCase();
}
/* The list a type shows without settling from it: a roastery shows the cafe's items. */
export function displayCatalogFor(typeId) {
  const v = catalogVentureId(typeId);
  return v !== typeId && WIRED_CATALOG_VENTURE_IDS.includes(v) ? getCatalogData(v) : null;
}

/* v615 - WHICH ROLES THE COUNTER ACTUALLY READS. The same rule catalogMonth uses (an item's role, plus the floor staff who
   carry the same item), exposed so the mishap table can ask whether a person's absence can reach the counter at all: a
   roastery's counter is its chefs and waiters, a shop whose items are rung up is its cashiers, and a cleaner's week off
   moves nothing. */
/* v817 - WHICH TRADES HAVE A DOOR, IN ONE PLACE. A frontage is what a shop has and a trade that sells its own time does not: a
   cafe, a pharmacy, a bookshop catch the people who walk past, and a software studio has no pavement to stand on. That one fact
   decides three things now - whose counter the staff are on, whether the month keeps a shelf, and whether the trade is anchored
   to its row or to its district - so it is one exported rule rather than a comparison copied into each of them. A second trade
   with no door joins this line. */
export function hasFrontage(biz) { return !!biz && biz.typeId !== 'software_studio'; }
export function counterRolesFor(biz) {
  const c = getVentureCatalog(biz && biz.typeId);
  if (!c || !Array.isArray(c.items)) return [];
  const frontage = hasFrontage(biz);
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  const out = new Set();
  for (const role of new Set(c.items.map(i => itemRoleFor(biz.typeId, i.prepRole || 'staff')))) {
    for (const w of staff) {
      const r = String(w.role || '').toLowerCase();
      if (r === role || (frontage && (r === 'waiter' || r === 'server'))) out.add(r);
    }
  }
  return [...out];
}
export function itemPriceMult(biz, itemId) {
  const m = Number(biz?.catalogPriceMult?.[itemId]);
  return Number.isFinite(m) && m > 0 ? Math.min(CATALOG_MAX_PRICE_MULT, Math.max(CATALOG_MIN_PRICE_MULT, m)) : 1;
}

/* The player's price move for one item, as a multiple of the default price. Returns the multiple actually stored. */
export function setItemPriceMult(biz, itemId, mult) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || !c.items.some(i => i.id === itemId)) return { ok: false, msg: 'No such product.' };
  const m = Math.min(CATALOG_MAX_PRICE_MULT, Math.max(CATALOG_MIN_PRICE_MULT, Number(mult)));
  if (!Number.isFinite(m)) return { ok: false, msg: 'Enter a price.' };
  if (!biz.catalogPriceMult) biz.catalogPriceMult = {};
  if (Math.abs(m - 1) < 1e-9) delete biz.catalogPriceMult[itemId]; else biz.catalogPriceMult[itemId] = m;
  return { ok: true, mult: m };
}

/* v560 - WHAT THE GOODS REALLY COST. The catalogue's unit cost is the invoice, and a counter loses a share of what it buys
   to trim, breakage, over-pour and staff meals before it ever sells. Six per cent is the assumption, it is small on purpose,
   and it is the only change made here: the catalogue's own costs and prices are untouched. */
const GOODS_HANDLING = 1.06;

function roleLabel(role) { return String(role || 'staff'); }

/* rawRevenueLocal: the old chain's revenue for the month (unrounded). localOf(usd): the local price of a USD 2026 figure.
   ownerHoursPerWeek: the owner's allocated weekly hours. Returns null when the venture has no catalogue. */
export function catalogMonth(biz, rawRevenueLocal, localOf, ownerHoursPerWeek = 0, demandMult = 1, levers = {}, ctx = {}) {
  const c = getVentureCatalog(biz?.typeId);
  if (!c || typeof localOf !== 'function') return null;
  const lp = usd => Math.max(0.01, Number(localOf(usd)) || 0);
  const baseRev = c.items.reduce((s, i) => s + i.baselineUnitsPerMonth * lp(i.priceUsd2026), 0);
  if (!(baseRev > 0)) return null;
  /* v678 - ONE SCALE ON BOTH SIDES. demandBase is built from biz.monthlyRev, the venture's own baseline month as the
     launch priced it (ventureLocalPricingIn: the row's USD 2026 takings converted at the country's rate, scaled by its
     wage level and the year's price level). baseRev is the same catalogue at today's local item prices, which go through
     a different conversion (catalogPriceLocal). The two are not the same money: his Manchester shop carries 28,206 of
     stored revenue against 4,510 of catalogue base, an index of 7.756, and his Egyptian roastery 42,266 against 4,107.
     An index is a ratio and a ratio of two different scales is not a number: a software studio was credited with 6.06
     times the audience its own catalogue says, and a shop with no shelf was charged goods for 7.8 to 11.7 times the units
     its catalogue sells. Both sides are now the venture's own baseline month, so a month trading at its baseline reads
     1.0, which is what the catalogue was calibrated to reproduce. baseRev stays as the denominator only for a business
     with no stored revenue to divide by. */
  const baseOwn = Math.max(0, Number(biz && biz.monthlyRev) || 0);
  const demandIndex = baseOwn > 0
    ? Math.max(0, rawRevenueLocal) / baseOwn
    : (baseRev > 0 ? Math.max(0, rawRevenueLocal) / baseRev : 0);
  /* v553 ONE SELLING FUNCTION. This path used to settle from baselines and a demand index of its own.
     It now builds the same ledger the enterprise path settles and hands it to settleItemLedger, so a
     company's month is decided in one place. The staff's hours are the service cap, exactly as in the
     chain, and a missing role is the cap rather than a warning: nothing is served without it. */
  const items = c.items.map(i2 => ({
    /* v557 - PIASTRES. In 1997 money a coffee is 1.20 and its goods cost 0.55; rounding both to whole pounds made the
       price equal the cost and every item sold at a zero margin. Price and input keep the piastres. */
    id: i2.id, name: i2.label, price: Math.max(0.01, Math.round(lp(i2.priceUsd2026) * itemPriceMult(biz, i2.id) * 100) / 100),
    basePrice: Math.max(0.01, Math.round(lp(i2.priceUsd2026) * 100) / 100), input: Math.max(0.01, Math.round(lp(unitCostOf(i2, biz)) * GOODS_HANDLING * 100) / 100),
    /* v635 - the item's own minutes (itemLoadMinutes), the figure the launch rota reads too. v560 had flattened this to a
       flat 3 minutes so two cafe staff would not serve what fourteen would; that flatness is what let five salon staff
       "serve" 6,094 services a month, so the minutes are the item's own again. */
    load: biz.itemMinutesV635 ? itemLoadMinutes(i2) : Math.max(.01, SERVICE.minutesPerPoint), weight: Math.max(.01, Number(i2.baselineUnitsPerMonth) || 1),
    role: itemRoleFor(biz.typeId, i2.prepRole || 'staff'), cycle: 0, active: true,
    /* v566 - THE SHELF. A door-chain shop used to rebuild this ledger with stock 0 every month, so its coffee could
       never be ordered, could never spoil and could never run out. The shelf he buys is stored on the business and read
       here; the settle then sells what is on it, spoils a share of what it did not sell, and stops at the empty shelf. */
    /* v567 - THE GOODS SOLD ARE CHARGED. The shelf was written with stockValue 0, and the settle prices what it sells at
       stockValue / stock, so every month sold its coffee with goods at zero: 1,686 units went out and COSTS carried none
       of what they cost. The shelf now carries its value at the item's own unit cost, so the month is charged for the
       goods it sold. */
    stock: Math.max(0, Number((biz.shelf || {})[i2.id]) || 0),
    /* v612 - the shelf is valued at what it paid, not at today's invoice. No S in this function: the fallback is the same
       local price the item line was just priced with. */
    stockValue: Math.round(Math.max(0, Number((biz.shelf || {})[i2.id]) || 0) * Math.max(0.01, Number(shelfCosts(biz)[i2.id]) || Math.round(lp(i2.unitCostUsd2026) * 100) / 100 * supplierPriceMult(biz, i2.id)) * 100) / 100,
    pending: null, wip: null, history: []
  }));
  const weightSum = items.reduce((a, x) => a + x.weight, 0) || 1;
  const load = items.reduce((a, x) => a + x.weight * x.load, 0) / weightSum;
  const staff = Array.isArray(biz.staff) ? biz.staff : [];
  /* v878 - THE OWNER'S MINUTES COME FROM THE ONE WRITER (businessCapacity.ownerRotaMinutes). ownerHoursPerWeek still wins when a
     caller passes one; otherwise the owner works his mode's hours and none when a manager runs the shop. */
  const ownerMinutes = ownerRotaMinutes({ mode: biz.mode || 'part_time', runBy: biz.runBy || 'self', hoursPerWeek: ownerHoursPerWeek });
  const frontage = hasFrontage(biz);
  const shortages = [];
  let serviceUnits = Infinity;
  let bindLoad = 0, bindHours = 0;
  const roleHave = {};
  const rolePlan = [];
  for (const role of [...new Set(items.map(i2 => i2.role))]) {
    const mine = items.filter(i2 => i2.role === role);
    /* v635 - MINUTES THIS ROLE SPENDS ON ONE UNIT OF THE WHOLE MIX, NOT ON ONE OF ITS OWN ITEMS. Dividing by the role's own
       weight treated every unit sold as that role's work, so a gym's trainer (sixty minutes a session, two item lines of
       six) capped the smoothies and the day passes too: 382 units sold using 7 percent of the trainers' hours. A unit of the
       mix draws on the trainer only for the share of it that is a trainer item. The people can serve what the busiest role
       can, in units of the mix; that is serviceUnits. */
    const mixWeight = items.reduce((a, x) => a + x.weight, 0);
    const roleLoad = mine.reduce((a, x) => a + x.weight * x.load, 0) / Math.max(.01, biz.itemMinutesV635 ? mixWeight : mine.reduce((a, x) => a + x.weight, 0));
    /* v559 - A waiter carries the same cup a chef makes. Before this, a waiter on the payroll added wage and no hours,
       so the hire screen offered a role that could not serve a single item. Every frontage shop's floor staff count
       toward whichever role the catalogue says does the work. */
    const onFloor = w => { const r = String(w.role || '').toLowerCase(); return r === role || (frontage && (r === 'waiter' || r === 'server')); };
    /* v615 - A SICK PERSON COMES OFF THIS ROLE'S HOURS, NOT OFF THE TAKINGS. One person out for a week is about a fifth of
       that person's month, so a role with one person on it loses a fifth of the counter and a role with five loses a
       twentieth: the shop with one cashier feels it and the shop with five chefs barely does, without anyone sizing it. */
    /* v615 - THE SHARE LANDS ON THE ROLE THE COUNTER READS, not on the payroll label. A waiter on the floor carries the same
       cup a chef makes (v559), so a waiter off sick has to come off the same hours the counter counts, or the shop pays the
       wage and feels nothing. The share is per role, so one person off is a fifth of a role of one and a twentieth of a
       role of five. */
    const outMap = levers.staffOut || {};
    const outRoles = [...new Set(staff.filter(onFloor).map(w => String(w.role || '').toLowerCase()))];
    const lostHands = Math.max(0, outRoles.reduce((a, r) => a + (Number(outMap[r]) || 0), 0));
    const roleHands = staff.filter(onFloor).length;
    /* THE SHARE IS OF THE ROLE'S OWN CAPACITY, which is what "per role" means: one person off is a fifth of a role with one
       on it and a twentieth of a role with five, so the thinnest role on the counter is the one that can cap the shop. */
    const outShare = roleHands > 0 ? Math.max(0, Math.min(1, lostHands / roleHands)) : 0;
    rolePlan.push({ role, roleLoad, have0: Math.max(0, roleHands * (1 - outShare) * STAFF_MINUTES_PER_MONTH) });
  }
  /* v636 - THE OWNER WORKS ONE ROLE. His hours were added to every role at once, so a self-run salon got him as a second
     stylist, cashier and receptionist in the same forty hours. They go to the role the shop is shortest of, the one that
     caps the month without him (the bottleneck), and to no other. A shop opened before v636 keeps the old reading (his
     hours on every role) until the owner closes it and opens again. */
  const ownerRole = biz.ownerOneRoleV636 && ownerMinutes > 0 && rolePlan.length
    ? rolePlan.reduce((best, r) => (r.have0 / Math.max(.01, r.roleLoad) < best.have0 / Math.max(.01, best.roleLoad) ? r : best)).role
    : null;
  /* Margin rules: a shop manager is a working head on the bottleneck role, not an extra head on top of coverage. */
  const managerMinutes = biz.manager && ['cafe','restaurant','bakery','salon','gym','retail','retail_shop','bookstore','roastery_chain'].includes(String(biz.typeId || '')) ? STAFF_MINUTES_PER_MONTH : 0;
  const managerRole = managerMinutes > 0 && rolePlan.length
    ? rolePlan.reduce((best, r) => (r.have0 / Math.max(.01, r.roleLoad) < best.have0 / Math.max(.01, best.roleLoad) ? r : best)).role
    : null;
  for (const rp of rolePlan) {
    const { role, roleLoad } = rp;
    const have = rp.have0 + (biz.ownerOneRoleV636 ? (role === ownerRole ? ownerMinutes : 0) : ownerMinutes) + (role === managerRole ? managerMinutes : 0);
    const can = have / Math.max(.01, roleLoad);
    if (can < 1) shortages.push({ role, neededHours: Math.round(roleLoad), availableHours: Math.round(have / 60),
      line: `Nothing is served without a ${roleLabel(role)}: the staff have no hours for it. Hire one on the Team tab.` });
    roleHave[role] = have;
    if (can < serviceUnits) { serviceUnits = can; bindLoad = roleLoad; bindHours = have; }
  }
  /* v553 the same chain as the enterprise path: people past the door, the share who come in, what a
     visit buys, what the staff can serve. A venture with no frontage (a software studio) takes its
     first step from its own market instead, and marketing is what moves it. */
  const weightSum2 = items.reduce((a, x) => a + x.weight, 0) || 1;
  const priceRatio = items.reduce((a, x) => a + x.weight * (x.price / Math.max(1, x.basePrice)), 0) / weightSum2;
  const skill = staff.length ? staff.reduce((a, w) => a + (Number(w.skill) || 50), 0) / staff.length : 50;
  const marketing = staff.filter(w => ['marketing', 'sales'].includes(String(w.role || '').toLowerCase())).length;
  /* v554 — a studio's audience no longer depends only on its own takings. Weights x demandIndex meant a studio with
     a product and no marketing had revenue 0, so index 0, so audience 0, for ever: the zero-capacity trap in a new
     hat. The floor is the owner's: a studio with a product but no reputation still reaches three in ten of its
     catalogue base, and marketing moves the rest. The floor is on the audience, not on revenue, so a studio that
     sells nothing still earns nothing — it just is not invisible. */
  const reach = 0.3 + 0.7 * demandIndex;
  let audience = Math.round(weightSum2 * reach * (1 + .3 * marketing));
  /* v656 - THE DOOR'S LEVEL IS THE TRADE'S OWN TURNOVER PER HEAD, NOT THE DISTRICT'S POPULATION. The door used to be
     set by the catchment alone (1 in 100 residents walking past times the conversion), so a shop's trade had nothing to
     do with what the trade actually turns over per person, and a two-person roastery booked a month that could not pay
     a real wage bill. The level now comes from the measured anchor in ventureCatalog.js - turnover per full-time head,
     from the trade's filed accounts - and the district modulates around it. A MEDIAN DISTRICT (the one whose population
     equals the city's median district population, the same figure chainPopulation already uses when a shop has no
     district) sits at exactly 1.0, so the anchor means what it says there. The modulation is clamped 0.6 to 1.6, which
     is an Estimate: no source says a district's passing trade tracks its population that tightly, only that it moves
     with it. 45 m2 is the neutral unit for the frontage factor, so the anchor is a 45 m2 unit in a median district. */
  /* THE TRADE'S FILED REFERENCE: the levers carry it where the caller passed one, and where it is absent the catalogue's own
     filed month is the reference (anchoredShopMonthlyDemand, ventureCatalog). Reading only the levers made a shop whose caller
     passed nothing look like a trade with no reference at all, which is how the roastery chain was misreported as having none:
     the catalogue files a month for it at 45 m2 with REFERENCE_ROTA 8. The catalogue reference is read only where the shop
     carries the demand-anchor flag (demandAnchorV656), because a shop opened before that anchor keeps the door it had
     (tests/v656-demand-anchor.test.js pins it), so his own shops keep their level for that reason, not for want of a
     reference. No trade is in that position any more: the bookstore, the last one whose catalogue row filed nothing, now files
     a month (ventureCatalog TRADE_TURNOVER_PER_HEAD, the US book trade's own filing for the USA and the German up-to-3-people
     class through the wage level everywhere else). */
  const anchorRevenue = Number(levers.anchorMonthlyRevenue)
    || (biz.demandAnchorV656 === true
      ? Math.max(0, Number(anchoredShopMonthlyDemand(biz.country || ctx.country, Number(ctx.year) || biz.foundedYear || 2026, biz.typeId, Number(biz.premises?.areaM2) || 45)) || 0)
      : 0);
  const weightAll = items.reduce((a, x) => a + Math.max(0.01, x.weight || 1), 0);
  const avgItemPrice = items.reduce((a, x) => a + x.price * Math.max(0.01, x.weight || 1), 0) / Math.max(0.01, weightAll);
  const { anchorFootfallDay: tradeAnchorFootfallDay, anchorUnitsCap } = anchoredDoor({ anchorMonthlyRevenue: anchorRevenue, avgItemPrice, country: biz.country || ctx.country });
  /* v830 - THE PAVEMENT IS THE PLACE'S, THE MONEY IS THE TRADE'S. The trade's own filed reference month still sets the LEVEL
     this shop trades at, because re-levelling every trade in the catalogue is its own change (see A below), but the street
     it stands on now has a footfall of its own, from the format it was bought as (footfallBands.js), and a shop cannot sell
     past what that street carries. Ruled 10 Dec 2026 (A): the band sets the LEVEL. The trade's reference still sets the
     ceiling (anchorUnitsCap) and its prices still set the money, so the same street carries the same people whatever the
     shop sells and the takings differ by what the trade charges. Every trade's level moves with this, which is why the
     release is argued on a margin sweep of all 35 trades against main, not on one shop. */
  /* A TRADE WITH NO FILED REFERENCE KEEPS THE LEVEL IT HAS TODAY. The band moves a shop only where its trade has a sourced
     reference to derive the trade's own conversion from; where there is none, the shop is read off its catchment exactly as
     before and the band is not applied, because the alternative is inventing a conversion for a trade nobody has priced.
     Every shop opened before the demand anchor is in that position; their level is unchanged by this release. The bookstore,
     which was the trade in it, now files a month and is priced off a pavement like the rest. */
  const band = tradeAnchorFootfallDay > 0 ? footfallBandFor(biz) : null;
  const anchorFootfallDay = band ? band.day : 0;
  /* THE TRADE'S OWN CONVERSION, derived from its own filed reference at this street's pavement: the conversion that books
     the reference month at the band. A bookshop and a cafe on the same street then sell what their own accounts say they
     sell, and the district is what moves them. */
  const tradeConversion = band && band.day > 0 ? (CONVERSION.base * (Number(tradeAnchorFootfallDay) || 0)) / band.day : 0;
  /* v817 - THE AUDIENCE OF A TRADE WITH NO DOOR IS ITS ROW'S WORTH, NOT ITS ITEM WEIGHTS. Every item weight summed, times reach,
     times marketing, is a count of catalogue units: it has nothing in it that knows what the trade is worth, which is why the
     software studio settled 50,629 EGP a year in Egypt against a row of 9,500 USD a month, at -252 per cent against a 14-26 band.
     A trade with no frontage is anchored to its row's monthly revenue (businessEngine passes it as anchorMonthlyRevenue now), and
     the levers still move the month around that anchor, which is what stops it becoming a fixed payout:
       reach          reputation and demand index, unchanged from the footfall path (a new studio reaches three in ten)
       marketing      the marketing and sales heads on the payroll, unchanged (1 + 0.3 a head)
       price          the catalogue's own per-item elasticity, applied once, in the ledger: the anchor below sets the units at
                      the catalogue's base prices and the ledger is what moves them when a price is changed, so a dearer item
                      sells fewer units and leaves more on each one
       supplier       the supplier quality and a missed delivery still multiply the wanted units below, as they do for a shop
       the rota       the service cap is applied after all of it, so a studio still cannot hand over more than its people can
     The price response is NOT re-derived here. The first cut of this anchor multiplied the audience by the price ratio to the power
     -0.6 and the ledger then applied each item's own elasticity on top of it, so a tenth on the price moved the month twice: the
     studio's takings FELL 3.7 per cent when it raised its prices, which is a lever pointing the wrong way. The catalogue's own
     elasticity is the one price response this file already has, every shop reads it, and the anchor sets the units at base prices
     and lets it act. The anchor is the row's figure, and nothing here reads a settled month, so no history is rewritten. */
  const baseAvgPrice = items.reduce((a, x) => a + (Number(x.basePrice) || 0) * Math.max(0.01, x.weight || 1), 0) / Math.max(0.01, weightAll);
  /* THE LEVERS AROUND A NO-DOOR ANCHOR, AND WHY THEY ARE NOT THE FOOTFALL REACH. reach above is 0.3 + 0.7 x demandIndex, and
     demandIndex is the trade's own takings over its own base, so a studio with no history reaches three in ten of its base and
     can only climb as its own takings build the index. That is right for a shop whose base is a catchment: nobody walks into a
     shop that opened last week. It is wrong for a trade with no door, because its base is not a catchment, it is the trade's own
     filed revenue, and the fixed point of that loop is the row itself reached only in the limit: measured on this branch the
     Egypt studio sat at 30 per cent of its row for its whole first year, -146 per cent against a 14-26 band.
     So a no-door trade opens AT its row, not at a third of it: 0.85 at no trading history (a trade nobody has heard of sits a
     seventh under its filed revenue), 1.0 at reference, and marketing and sales heads on the payroll add 30 per cent each. The
     ASSUMPTIONS are the 0.85 and the 0.3 a head; the anchor itself is the row's own figure, read nowhere else. */
  /* QUALITY, FOR A TRADE WITH NO SHELF TO PUT IT ON. A shop's quality reaches its month through the supplier it buys on, and
     this file's only supplier record is the coffee house, so a studio's quality was the one lever the anchor could not move: the
     team's skill was computed above and read by the frontage chain alone, and hiring a better developer changed nothing but the
     wage bill. The rule used here is the file's own, from businessQualityMult: each ten points of quality is one per cent more
     demand, and 50 (the standard house) is 1.00, so a team at the trade's ordinary skill reads exactly the anchor and a better
     one reads above it. The size is the shop rule and it is small on purpose; if a professional trade's quality should count for
     more than a shop's, that is a ruling and a source, not a number moved to make a margin. */
  const skillLeverage = 1 + (Math.max(0, Math.min(100, Number(skill) || 50)) - 50) / 1000;
  const noDoorLeverage = (1 + 0.3 * marketing) * (0.85 + 0.15 * Math.max(0, Math.min(1, Number(demandIndex) || 0))) * skillLeverage;
  const anchoredAudience = anchorRevenue > 0 && baseAvgPrice > 0
    ? Math.round((anchorRevenue / baseAvgPrice) * noDoorLeverage)
    : 0;
  /* A NO-DOOR TRADE ONLY. This override first shipped without the frontage test and moved a BOOKSTORE's month: a shop with a door
     keeps its footfall audience, which is what its district, its frontage and its conversion are for, and only a trade with no door
     takes its audience from its row. Caught by v221-viability-calibration (bookstore warns, and it settles profitable). */
  if (!frontage && anchoredAudience > 0) audience = anchoredAudience;
  /* v663 - THE CAP IS THE ROTA. The service cap was built from each role's own load, and those loads came out so large that
     two people on the payroll booked a full 45 m2 cafe's month (measured: 2 heads 214,409, 8 heads 210,282), so a player
     could staff a counter with two and sell as if eight were behind it. What one person hands over in a month is
     itemsPerPerson (10,380 paid minutes over 3 minutes an item, 3,460), the same function the rota and the hire row read,
     checked against published Transactions per Labor Hour (10 to 16 an hour; 3,460 items is 14.3 visits an hour at the
     1.4-item ticket). The month now cannot hand over more than its people can serve. */
  /* v663 - launch-flag gated: a shop opened before v656 keeps the month it always had, and a saved shop is never restated
     by a capacity rule that arrives with the anchor. */
  /* v664 - THE CAP IS THE ROTA'S OWN HOURS, NOT ITS HEADCOUNT. serviceUnits is already what the binding role's available
     minutes can hand over (bindHours over its load), so a headcount times itemsPerPerson cap on top of it ignored two things
     the month already knows: the owner's own hours, which stand on the counter, and a person off sick, whose week never
     reaches the cap. Measured: a self-run one-barista cafe read the same 5,916 items served with the barista well and with
     her off a week, so a sick rota cost that shop nothing and the mishap line priced to 0.000. The per-head figure still
     binds where the item's own load is lighter than three minutes: 10,380 paid minutes over SERVICE.minutesPerPoint is
     itemsPerPerson, the TPLH-checked 3,460 for a cafe. */
  /* v664 - THE CAP IS THE ROTA IN PAID MINUTES, NOT ITS HEADCOUNT. A headcount times itemsPerPerson ignored two things the
     month already knows: the owner's own hours, which stand on the counter, and a person off sick, whose week never reached
     the cap. Measured: a self-run one-barista cafe read the same 5,916 items served with the barista well and with her off
     a week, so a sick rota cost that shop nothing and the mishap line priced to 0.000. The cap is now the rota's available
     minutes over SERVICE.minutesPerPoint (10,380 paid minutes a head, so a cafe head is the TPLH-checked 3,460 items), which
     is the same figure it was for a full rota with nobody off, and it moves with the owner's hours and with a week lost. */
  /* v825 - EVERY TRADE IS CAPPED BY ITS OWN PEOPLE, NOT ONLY THE ANCHORED ONES. The service cap ran only for a shop with
     demandAnchorV656, so a GYM and a BOOKSTORE - neither of them a footfall trade, so neither anchored - had no staff cap at
     all: the Egyptian gym served 1,236 memberships on nine heads because nothing in its month asked what nine people can
     serve. Measured on a fresh Egypt launch: cafe, salon and bakery are anchored and capped, gym and bookstore are not. The
     cap is the same arithmetic for every trade - the rota's available minutes over what one head serves, with the trade's own
     per-head figure where it has one (ventureCatalog SERVES_PER_HEAD_MONTH_V822) - so it is not a second rule, it is the one
     rule reaching the trades it never reached. A saved shop opened before the anchor keeps the month it always had only where
     the launch flag is absent AND the trade is anchored; a gym or a bookstore has never had the cap, so there is no month of
     theirs to restate and no grace to give. */
  {
    const rotaMinutes = Object.values(roleHave).reduce((a, m) => a + (Number(m) || 0), 0);
    /* v822 - and the trade's own per-head figure: a gym membership, a salon client and a book are not 3-minute counter
       transactions, so the cap multiplies the rota by what the trade's own head serves (ventureCatalog SERVES_PER_HEAD_MONTH_V822). */
    /* Weak-area slice A (cafe balance): the v664 rule above says this cap is the rota's minutes over
       SERVICE.minutesPerPoint - an item costs three minutes of staff time all-in (order, make, hand over,
       clear), however light its prep load is - but the code divided by the mix's prep load, so a cafe head
       served 5,916 items a month (34 an hour, sustained) against the TPLH-checked 3,460 the comments claim,
       and a two-head cafe booked the eight-head anchor month. The prep load still binds where it is heavier
       than three minutes (a restaurant plate); it no longer beats the counter floor where it is lighter. */
    const capLoad = biz.counterCapV1 === true ? Math.max(Number(bindLoad) || 0, SERVICE.minutesPerPoint) : (Number(bindLoad) || SERVICE.minutesPerPoint);
    const capUnits = (rotaMinutes / STAFF_MINUTES_PER_MONTH) * itemsPerPerson(capLoad, biz.typeId);
    serviceUnits = Math.min(Number.isFinite(serviceUnits) ? serviceUnits : Infinity, Math.max(1, capUnits));
  }
  /* Weak19-A: a paid sell-more upgrade or launched line is room to serve
     more, so it lifts what the rota can hand over. On the door alone it
     settled nothing for a salon or gym already at its service cap. */
  if (Number.isFinite(serviceUnits) && Number(levers.serviceShare) > 0) serviceUnits *= 1 + Number(levers.serviceShare);
  const chain = frontage
    ? demandChain({ year: Number(ctx.year) || biz.foundedYear || 2026, country: ctx.country || biz.country }, biz, { quality: Math.max(0, Math.min(100, (Number(biz.repeatRate) || 0) * 100)), condition: Number(biz.premises?.conditionPct ?? 90), skill, priceRatio, serviceUnits, demandMult, anchorUnitsCap, anchorFootfallDay, footfallBand: band || null, conversionBase: tradeConversion, recipeFactor: biz.recipeDemandV657 ? recipeFactorOf(biz, items) : 1, footfallShare: levers.footfallShare || 0, ticketShare: levers.ticketShare || 0, conversionShare: levers.conversionShare || 0, rivalShare: levers.rivalShare || 0, rampShare: levers.rampShare, minutesPerItem: bindLoad || SERVICE.minutesPerPoint })

    /* v560 - A STUDIO WITH NO FRONTAGE IS STILL LIMITED BY ITS PEOPLE. This branch set the month to the whole audience and
       carried the service cap beside it, so a studio sold more than its staff could hand over - the same displayed-but-not-
       binding cap as the shop floor had. What it can serve is what it sells. */
    : (() => { const served = Number.isFinite(serviceUnits) ? Math.min(audience, Math.max(0, serviceUnits)) : audience;
      return { footfallDay: 0, visitsDay: served / 30.4, conversion: 0, ticket: 1, unitsMonth: served, wantedUnits: audience, serviceUnits, frontage: false, marketing }; })();
  /* v559 - THE RUSH. A day's visits do not arrive evenly: the busiest hour carries about a fifth of them, and a team that
     serves N people an hour serves at most N divided by that share in a day. A shop whose door brings more turns them
     away at the counter - the queue is a figure on the card, never a silent cap - and one more pair of hands is what
     shortens it. PEAK_SHARE is an assumption, stated here and nowhere on a player's screen. */
  const PEAK_SHARE = 0.20;
  const staffOnService = bindHours / STAFF_MINUTES_PER_MONTH;
  const minutesPerVisit = Math.max(0.01, bindLoad * (Number(chain.ticket) || 1));
  const teamVisitsHour = staffOnService * 60 / minutesPerVisit;
  const rushUnits = teamVisitsHour / PEAK_SHARE * (Number(chain.ticket) || 1) * 30.4;
  const doorUnits = Math.max(0, Math.round(chain.unitsMonth));
  const rushCapped = frontage && bindHours > 0 && rushUnits < doorUnits;
  /* WHAT HE BUYS, ON THE MONTH. The quality of the supplier's beans moves how many come back; a missed delivery takes half
     the month's stock, which for a shop that keeps no shelf is half the trade it can do. Both read the one supplier record. */
  const supplierQuality = businessQualityMult(biz);
  const supplierShort = biz.supplierShortInputs && biz.supplierShortInputs.beans ? 0.5 : 1;
  /* Weak10-B: positioning reaches the catalogue month here, as wanted
     units at the item prices on the list. The service cap, the rush
     cap above and the shelf still bind in the settle below, so a shop
     that cannot serve more gains less than the quoted 9% — the quote
     says "up to" for exactly this reason. */
  const positioning = pricingPositioningFor(biz);
  const wantedUnits = Math.round((frontage ? (rushCapped ? Math.max(0, Math.round(rushUnits)) : doorUnits) : audience) * supplierQuality * supplierShort * (positioning ? positioning.revMult : 1));
  /* once a shop has a shelf it keeps one: an empty shelf is a shop that cannot sell, not a shop without stock (v837: the
     rule itself lives in shopHasShelf, so the month and the shelf write-back cannot answer it differently) */
  const hasShelf = shopHasShelf(biz);
  /* v817 - WHICH TRADES HAVE A SHELF, AND WHY. A shelf is a thing a customer takes away: a cafe's cups, a shop's stock, a
     pharmacy's boxes. A trade with no frontage sells its own time and its own product, so it has nothing on a shelf to run out
     of, and applying the shop rule to it is how the software studio came to read limit "stock" and sell 115 units of a 729-unit
     month off an empty shelf: it was being told to restock a shop it does not have. THE LIST IS THE FRONTAGE FLAG ABOVE, which
     is one line (biz.typeId !== 'software_studio'): frontage trades hold stock, a trade with no frontage does not. Every other
     trade that settles from a catalogue - logistics, community_pharmacy, the professional trades - has premises and a shelf, and
     keeps the stock rule. If a second no-door trade is ever added, it joins that flag, not a second list. */
  const hasStock = hasShelf && frontage;
  const stockBefore = {};
  for (const it of items) stockBefore[it.id] = Math.max(0, Number(it.stock) || 0);
  /* v615 - WHAT THE SHELF LOSES, AND THE BAD BATCH SIZED ON THIS MONTH'S OWN TAKINGS. A bad batch is proposed as points of
     the month's takings, and this is the one function that knows what the month takes: it settles once to read the takings,
     then turns the points into a rate on the shelf it is about to expire and settles again. Two settles, one shelf - the
     ledger is rebuilt for the second pass, so nothing is expired twice and the shelf's draw still equals what sold plus
     what spoiled. */
  /* v635 - EACH ITEM DRAWS ON ITS OWN ROLE'S MINUTES. One pool shared by every item let the sales drift toward the items
     that use the busiest role (a restaurant's two chefs worked 26,056 minutes of 20,760). Each role is settled with only
     its own hours and its own share of the month's demand; the rows come back together in the catalogue's order. */
  /* a shop opened before v635 settles as it always did: one pool of minutes for every item */
  const settlePooled = rate => settleItemLedger({ version: 1, lastMonth: null, lastResult: null, items: items.map(x => ({ ...x, history: [] })) },
    { month: 0, capacity: Math.max(0, serviceUnits * load), demand: wantedUnits, workforceFactor: 1, stocked: hasStock, spoilageRate: hasStock ? rate : 0 });
  const settleWith = rate => {
    if (!biz.itemMinutesV635) return settlePooled(rate);
    const roles = [...new Set(items.map(x => x.role))];
    const mixW = items.reduce((a, x) => a + x.weight, 0) || 1;
    let cum = 0, given = 0;
    const rows = [];
    for (const role of roles) {
      const mine = items.filter(x => x.role === role);
      cum += wantedUnits * mine.reduce((a, x) => a + x.weight, 0) / mixW;
      const demand = Math.max(0, Math.round(cum) - given); given += demand;
      const got = settleItemLedger({ version: 1, lastMonth: null, lastResult: null, items: mine.map(x => ({ ...x, history: [] })) },
        { month: 0, capacity: Math.max(0, roleHave[role] || 0), demand, workforceFactor: 1, stocked: hasStock, spoilageRate: hasStock ? rate : 0 });
      rows.push(...got.rows);
    }
    return { rows: rows.sort((a, b) => items.findIndex(x => x.id === a.id) - items.findIndex(x => x.id === b.id)) };
  };
  const baseRate = shelfSpoilageRate(biz.typeId) + Math.max(0, Number(levers.spoilageAdd) || 0);
  let settled = settleWith(baseRate);
  const batchPoints = hasStock ? Math.max(0, Math.min(BAD_BATCH.maxPoints, Number(levers.batchPoints) || 0)) : 0;
  if (batchPoints > 0) {
    const shelfWorth = items.reduce((a, x) => a + (Number(x.stockValue) || 0), 0);
    const takings = settled.rows.reduce((a, r) => a + (Number(r.revenue) || 0), 0);
    const add = shelfWorth > 0 ? Math.min(BAD_BATCH.maxRateAdd, batchPoints * takings / shelfWorth) : 0;
    if (add > 0) settled = settleWith(baseRate + add);
  }
  /* v730 - THE COST OF ONE UNIT IS THE COST THE MONTH CHARGED FOR IT. This row carried the catalogue's input price, which
     the month never charges: the goods line charges what the shelf paid, so the card said 0.27 a unit for a coffee while
     the month's own row said 0.29, and the cash-shortfall branch below charged that 0.29. The row now carries cogs over the
     units it sold - the charged figure - and falls back to the catalogue's price only on a line that sold nothing, where
     there is no charged figure to print. */
  const shelfUnitCharged = (r, it) => {
    const sold = Number(r.units) || 0;
    if (sold > 0) return Math.max(0.01, Math.round(((Number(r.direct) || 0) / sold) * 100) / 100);
    return Math.max(0.01, Math.round((Number(it.input) || 0) * 100) / 100);
  };
  const outItems = settled.rows.map(r => {
    const it = items.find(x => x.id === r.id) || {};
    return { id: r.id, label: it.name, expired: Math.round(Number(r.expired) || 0), expiredCost: Math.round((Number(r.expiredCost) || 0) * 100) / 100, shelfBefore: Math.round(stockBefore[r.id] || 0), role: it.role === 'staff' ? null : it.role, price: Math.max(0.01, Math.round(Number(r.price) * 100) / 100), unitCost: shelfUnitCharged(r, it),
      /* THE SUPPLIER'S PRICE LANDS ON THE GOODS LINE, HERE. The shelf is priced at what it was bought for, so a cheaper
         supplier never reached the goods cost; the month charges the goods it sold at the price of the house it buys from. */
      /* v613 - THE HOUSE HE BUYS FROM IS IN THE COST OF THE STOCK, NOT A TAX ON THE SALE. The supplier's multiplier used to
         land here, on everything sold, including stock that was bought before he changed house: the shelf was carried at one
         price and charged at another. It now lands on the purchase (see shelfUnitCost and the order quotes), so a cheaper
         supplier lowers what the order costs and what the new stock is carried at, and the goods line is what the shelf paid. */
      units: Math.round(r.units * 100) / 100, revenue: Math.round(r.revenue), cogs: Math.round(r.direct),
      priceMult: itemPriceMult(biz, r.id), bound: r.bound || 'people' };
  });
  const revenueExact = outItems.reduce((a, x) => a + x.revenue, 0);
  /* v567 - WHAT THE SHELF LOST, IN MONEY. The settle counts the units that expired; this is those units at their own unit
     cost, so the month carries the loss as its own line. */
  /* v613 - WHAT THE SHELF PAID FOR WHAT IT LOST. The write-off used to be the expired units times the catalogue's input price,
     so a house that charges 20 percent more wrote the loss off 20 percent light, and the goods line and the write-off valued the
     same shelf at two prices. The ledger expires the units at the shelf's own average cost and reports that money on the row;
     the month reads it. One figure, one owner. */
  const spoilageExact = settled.rows.reduce((a, r) => a + (Number(r.expiredCost) || 0), 0);
  const cogsExact = outItems.reduce((a, x) => a + x.cogs, 0);
  const cogsDefault = c.items.reduce((a, i2) => a + i2.baselineUnitsPerMonth * demandIndex * lp(unitCostOf(i2, biz)), 0);
  const best = outItems.reduce((b2, it) => (!b2 || it.revenue > b2.revenue ? it : b2), null);
  const lostUnits = settled.rows.reduce((a, r) => a + (r.lost || 0), 0);
  const limit = shortages.length ? 'staff' : (lostUnits > 0 ? (settled.rows.some(r => r.bound === 'staff') ? 'service' : 'stock') : 'people');
  const settledLimit = chainLimit({ staffFactor: 1, rows: settled.rows });
  /* v594 - WHEN THE RUSH IS WHAT STOPS THE MONTH, THE LIMIT IS THE TEAM. The settle was handed the door's items already
     trimmed to what the busiest hour can turn, so it lost nothing and called the limit the door - while the hire row, on
     the same screen, priced a hire against the rush and said one more person adds 2,520 items. The two rows contradicted
     each other on his coffee shop. The rush is the limit when the rush trimmed the door, and the shelf keeps precedence
     because stock is the thing he can fix today. */
  const limitWord = shortages.length ? 'staff' : (settledLimit === 'stock' ? 'stock' : (rushCapped ? 'service' : settledLimit));
  /* v558 - WHAT THE STAFF COULD ACTUALLY MAKE. The rota's role average says 6,302 items, but the mix decides: seven
     espressos an hour and one cake are not the same minutes. When the month is bound by what the staff can make, the
     card says the number they really made and how many the door would have bought, instead of a capacity figure the
     month never reached. */
  const soldUnits = outItems.reduce((a, x) => a + (Number(x.units) || 0), 0);
  const servedUnits = settledLimit === 'service' ? Math.round(soldUnits) : Math.round(serviceUnits);
  /* the settle consumes item.stock as it goes, so the shelf after the month is counted from the stock it opened with */
  const shelfAfter = {};
  for (const r of settled.rows) {
    shelfAfter[r.id] = Math.max(0, Math.round((stockBefore[r.id] || 0) - (Number(r.units) || 0) - (Number(r.expired) || 0) + (Number(r.received) || 0)));
  }
  return { shelfAfter, shelfRate: hasStock ? shelfSpoilageRate(biz.typeId) : 0,
    revenue: Math.max(0, Math.round(revenueExact)), cogs: Math.round(cogsExact), spoilage: hasStock ? Math.round(spoilageExact) : null, cogsDelta: cogsExact - cogsDefault, demandIndex: Math.round(demandIndex * 1000) / 1000,
    items: outItems, bestSellerId: best && best.revenue > 0 ? best.id : null, capacity: shortages,
    chain: { ...chain, wantedUnits, unitsMonth: soldUnits, serviceUnits: servedUnits, lostUnits: Math.round(lostUnits), limit: limitWord, frontage,
      itemsPerHour: load > 0 ? Math.round(60 / load) : null, mixMinutes: Math.round(load * 100) / 100,
      peakVisits: Math.round((Number(chain.visitsDay) || 0) * PEAK_SHARE), peakServed: Math.round(teamVisitsHour),
      staffOnService: Math.round(staffOnService * 100) / 100, rushUnits: Math.round(rushUnits), doorUnits,
      queueLost: rushCapped ? Math.max(0, doorUnits - wantedUnits) : 0,
      /* v601 - WHAT THE SHELF HELD AND WHAT WAS LEFT, on the chain itself, so a screen reads one field instead of rebuilding
         the arithmetic from the item rows. shelfUnits is what stood on the shelf when the month opened; leftUnits is what
         was still there when it closed, after selling and spoiling. */
      shelfUnits: Math.round(Object.values(stockBefore).reduce((a, b) => a + (Number(b) || 0), 0)),
      leftUnits: Math.round(Object.values(shelfAfter).reduce((a, b) => a + (Number(b) || 0), 0)) } };
}

/* v559 - WHAT ONE MORE PERSON IS WORTH. The hire screen used to say what a role was paid and nothing about what it
   bought, so a chef who could not pay for himself looked the same as one who could. These are the same three figures
   the month itself uses: the items one more head serves in the rush (or none, when the door is the limit), the items
   that would pay the wage at this shop's own contribution per item, and the month the two leave behind. */
const FLOOR_ROLES = ['waiter', 'server', 'chef', 'barista', 'cashier', 'staff', 'baker', 'cook'];
/* The current month's door, computed without settling anything: the same call the month makes, on a copy. */
export function currentChainFor(S, biz, ctx = {}) {
  if (!S || !biz || !getVentureCatalog(biz.typeId)) return null;
  try {
    const base = Number(biz.lastPL?.revenue) || Number(biz.monthlyRev) || 0;
    const cat = catalogMonth(biz, base, usd => localPrice0(S, usd, biz.typeId, biz), ownerHoursForBusiness(S, biz), 1, {}, { year: Number(ctx.year) || Number(S.year) || 2026, country: biz.country || S.country });
    return cat && cat.chain ? cat.chain : null;
  } catch (e) { return null; }
}

export function hireFigures(biz, role, wage) {
  const pl = biz?.lastPL, ch = pl?.chain;
  const floorRole = FLOOR_ROLES.includes(String(role || '').toLowerCase());
  /* v601 - A HIRE ROW IS NEVER EMPTY. It said nothing at all when the month carried no usable chain, so a player could not
     tell what a hire adds in either direction. Every row now says one of two things: the items and money it adds, or one
     plain line saying what is stopping it. */
  const serves = Math.max(0, Math.round(Number(ch && ch.itemsPerPersonMonth) || itemsPerPerson(SERVICE.minutesPerPoint, biz && biz.typeId)));
  const usable = !!(ch && ch.frontage && Number(ch.staffOnService) > 0 && Number(ch.rushUnits) > 0);
  const units = Number(ch && ch.unitsMonth) || 0;
  const contribution = units > 0 ? (Number(pl.revenue) - Number(pl.goods)) / units : 0;
  const limit = String((ch && ch.limit) || '');
  /* v594 - WHAT ONE PERSON SERVES IS THE CAP'S OWN FIGURE, NOT A SECOND ONE WORKED OUT HERE. serves is the same number the
     rota divides the door by and the cap multiplies the heads by. adds is how much of it this shop can actually sell, so the
     row never promises a hire the door will not use. */
  const rushAdd = usable && floorRole
    ? Math.max(0, Math.round(Math.min(ch.doorUnits, ch.rushUnits / ch.staffOnService * (ch.staffOnService + 1)) - Math.min(ch.doorUnits, ch.rushUnits)))
    : 0;
  /* v594 - A HIRE CANNOT SELL WHAT IS NOT ON THE SHELF. */
  const adds = limit === 'stock' ? 0 : Math.min(serves, rushAdd);
  const payItems = contribution > 0 && Number(wage) > 0 ? Math.ceil(Number(wage) / contribution) : null;
  const n = v => Math.round(Number(v) || 0).toLocaleString('en-US');
  const r0 = String(role || '').toLowerCase();
  /* v600 - WHEN A HIRE ADDS NOTHING, THE ROW SAYS WHY IN THE MONTH'S OWN FIGURES. */
  let why = null;
  const driverOnPayroll = (biz.staff || []).some(e => String(e && e.role || '').toLowerCase() === 'driver');
  const driverRole = String(role || '').toLowerCase() === 'driver';
  const fee = courierFeeFor(biz);
  /* v602 - ONE SHORT LINE. Four rows printed the same long sentence and it read as a wall of words in a narrow column. */
  if (driverRole) {
    const perMonth = Math.ceil((Number(wage) || 0) / COURIER.share);
    why = fee > 0
      ? `Delivery is on: this driver saves the ${formatMoney(fee, biz.figuresCurrency || biz.country)} courier fee.`
      : driverOnPayroll
        ? 'Delivery is on and a driver is already on the wage bill: a second one saves nothing.'
        : `Delivery is off. On, a driver saves ${Math.round(COURIER.share * 100)}% of delivery takings: above ${formatMoney(perMonth, biz.figuresCurrency || biz.country)} a month he pays for himself.`;
  } else if (adds === 0) {
    if (!floorRole) {
      why = r0 === 'cleaner'
        ? `Keeps the shop clean: hygiene ${n(biz.hygiene ?? 80)} of 100. Below 35 the month loses 15% of sales.`
        : r0 === 'security'
          ? `Stands between the till and a robbery: ${robberySentence(biz, pl)}.`
          : r0 === 'manager'
            ? `Runs the shop so you do not work its ${n(Math.round(Number(hoursNeededForMode(biz.mode)) || 0))} hours a month yourself.`
            : 'Nothing in the month reads this job yet.';
    } else if (limit === 'stock') {
      why = `Shelf is the limit: sold ${n(ch.unitsMonth)} of ${n(ch.shelfUnits)}. Stock up first.`;
    } else if (!usable) {
      why = 'The last month was not priced by the team\'s hours. The next one will be.';
    } else if (limit === 'people') {
      /* v9xx - CREW BEYOND WHAT THE DOOR FEEDS ADDS COST AND NOT TRADE. The row said "the door brings X and the team serves Y,
         more trade first", which describes the two figures without saying what the hire costs him. The month's own limit
         names the answer: when the door is what binds, the shop already sells everything the street brings and one more
         person is their wage and nothing else. Muse's ruling, 11 Dec 2026: the waste has to be the player's choice to make,
         so the row says what it costs him before he makes it. */
      /* Batch56 audit: the wage figure is already on the hire row, and
         putting it in this sentence made the same shop fact print once
         per floor post (three times on a settled cafe) because no two
         copies matched. Without the figure the copies match, the Team
         page prints the sentence once, and each row still carries its
         own wage beside its Hire button. */
      why = 'The door already feeds everything this shop can serve: another person adds a wage a month and no trade.';
    } else {
      why = `The door brings ${n(ch.doorUnits)} items a month and the team serves ${n(ch.rushUnits)}. More trade first.`;
    }
  }
  /* a driver's month is the courier fee he takes off the shop, less his wage */
  const driverSaving = String(role || '').toLowerCase() === 'driver' ? courierFeeFor(biz) : 0;
  return { serves, adds, why, contribution: Math.round(contribution * 100) / 100, payItems, month: Math.round(adds * contribution + driverSaving - (Number(wage) || 0)), floorRole };
}

/* ---------------------------------------------------------------- *
   Step 3: the Products & services card. Reads the catalogue, the player's price moves and the last settled month.
   ---------------------------------------------------------------- */
const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
/* v477: a cafe sells food and drink, so its prices and unit costs use the consumer food and drink level; other catalogue ventures keep eraUsdCost.
   v558: a roastery sells food and drink too, and this list drifting from the settle's own list is what printed 0.71 EGP
   for a cup the month charged at 3.00. The list is kept for callers that ask the question, but the price itself now
   comes from catalogLocalPrice, the one function the month also reads. */
export const usesFoodDrinkLevel = typeId => typeId === 'cafe' || typeId === 'restaurant' || typeId === 'bakery' || typeId === 'roastery_chain';
const localPrice0 = (S, usd, typeId, biz = null) => Math.max(0.01, Number(biz ? catalogPriceLocal(S, biz, usd) : catalogLocalPrice(S, usd, typeId)) || 0);

/* Set one item's price in local money. Stored as a multiple of the default price so it tracks the currency and the era. */
export function setItemPrice(S, biz, itemId, priceLocal) {
  const c = getVentureCatalog(biz?.typeId);
  const item = c && c.items.find(i => i.id === itemId);
  if (!item) return { ok: false, msg: 'No such product.' };
  const p = Number(priceLocal);
  if (!(p > 0)) return { ok: false, msg: 'Enter a price above zero.' };
  const price0 = localPrice0(S, item.priceUsd2026, biz.typeId, biz);
  const r = setItemPriceMult(biz, itemId, p / price0);
  if (!r.ok) return r;
  /* v558 - say the price the month will charge, to the piastre the ledger charges */
  const charged = Math.max(0.01, Math.round(price0 * r.mult * 100) / 100);
  const clamped = Math.abs(r.mult - p / price0) > 1e-9;
  return { ok: true, msg: clamped ? `${item.label} price limited to ${formatMoney(charged, S.country)} (half to double the usual price).` : `${item.label} now ${formatMoney(charged, S.country)}. Customers react from next month.` };
}


/* THE SUPPLIERS LINE, ON THE PRODUCTS TAB, ABOVE THE LIST. It shows for any business that buys an input, whether or not it
   has ever picked one: the usual house is marked as bought from until the player chooses otherwise. One row per supplier,
   three plain facts: what it does to the cost, what it does to the cup, how often a delivery is missed. */
function supplierLineHtml(biz) {
  const inputs = [...new Set((catalogItemIds(biz?.typeId) || []).map(inputForItem).filter(Boolean))];
  if (!inputs.length) return '';
  return inputs.map(inputId => {
    const now = chosenSupplier(biz, inputId);
    if (!now) return '';
    const rows = supplierOptions(inputId).map(sup => {
      const cur = now.id === sup.id;
      const pctOff = Math.round((1 - sup.priceMult) * 100), pctUp = Math.round((sup.priceMult - 1) * 100);
      const price = pctOff >= 1 ? `${pctOff}% cheaper` : pctUp >= 1 ? `${pctUp}% dearer` : 'about the usual price';
      const misses = Math.max(1, Math.round(100 / Math.max(1, 100 - (Number(sup.reliabilityPct) || 100))));
      const late = misses >= 50 ? 'almost never late' : `misses about 1 delivery in ${misses}`;
      return `<div class="prod-supplier" style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:3px 0;">
        <span><strong>${esc(sup.name)}</strong> · ${esc(price)} · quality ${Math.round(sup.quality)} of 100 · ${esc(late)}</span>
        <span>${cur ? '<span class="muted">Buys here now</span>' : `<button class="btn btn-sm" data-action="biz-input-supplier" data-biz="${esc(biz.id)}" data-input="${esc(inputId)}" data-supplier="${esc(sup.id)}">Choose</button>`}</span>
      </div>`;
    }).join('');
    const label = inputId === 'beans' ? 'Beans' : inputId;
    /* Batch53 audit: every supplier printed flat above the products
       (six rows on a cafe), so the Products page ran past 650
       visible words. The list folds under its head, which still
       names who the shop buys from now and how many there are;
       every supplier and Choose button stays inside. */
    const count = supplierOptions(inputId).length;
    return `<details class="tap-section prod-suppliers" data-panel="prod-suppliers-${esc(inputId)}" style="margin:4px 0 8px;"><summary><span>Suppliers · ${esc(label)} from ${esc(now.name)}</span><span class="hud-pill">${count} supplier${count === 1 ? '' : 's'} · tap to open</span></summary>${rows}</details>`;
  }).join('');
}

export function catalogCardHtml(S, biz, opts = {}) {
  const c = getVentureCatalog(biz?.typeId) || (opts.display ? displayCatalogFor(biz?.typeId) : null);
  if (!c) return '';
  /* Read-only when this type shows another venture's list: the month is not priced from it, so it offers no price. */
  const readOnly = opts.readOnly === true || !settlesFromCatalog(biz?.typeId);
  const last = biz.lastPL && Array.isArray(biz.lastPL.items) ? biz.lastPL : null;
  /* v559 — "none yet" ON A MONTH THAT HAS MONEY. A month settled before the item ledger existed has revenue and costs but
     no items array, and the card printed "none yet" against every item beside 33,751 of takings: it read as a broken game.
     "None yet" is only true before a business's first settled month. An older record says so instead. */
  const legacy = !!(biz.lastPL && !Array.isArray(biz.lastPL.items));
  const money = v => esc(formatMoney(Math.round(v * 100) / 100, S.country));
  /* unit prices and costs keep their piastres; totals print whole */
  const num2 = v => esc((Math.round(Number(v) * 100) / 100).toFixed(2));
  /* A PRICE IS A PRICE IN A CURRENCY. The card printed "Cost 0.33 · Margin 78%" and "Order 7 days of espresso · 47.00 for
     141" with no money named anywhere, so the player could not tell a pound from a piastre. Unit figures keep their
     decimals and now carry the code the business books in. */
  const curCode = formatMoney(0, biz.figuresCurrency || biz.country || S.country).replace(/^0\s*/, '');
  const itemPrices = [];
  const rowList = c.items.map(i => {
    const m = itemPriceMult(biz, i.id);
    /* v558 - THE PRICE PRINTED IS THE PRICE CHARGED, and the cost printed is the cost charged, to the piastre.
       settleItemLedger keeps the piastres (a coffee's goods cost 0.89 in 1997 Cairo, not 1), so the card keeps them
       too: rounding either side to the pound printed a margin the month does not run. Totals stay whole. */
    const price = Math.max(0.01, Math.round(localPrice0(S, i.priceUsd2026, biz.typeId, biz) * m * 100) / 100);
    itemPrices.push(price);
    const cost = Math.max(0.01, Math.round(localPrice0(S, unitCostOf(i, biz), biz.typeId, biz) * 100) / 100);
    const margin = price > 0 ? Math.round((price - cost) / price * 100) : 0;
    const sold = last ? last.items.find(x => x.id === i.id) : null;
    /* v565 - WHAT IS ON THE SHELF, AND HOW LONG IT LASTS. Stock expired and a shop ran dry with nothing said: the first
       news was a month that sold nothing. Every line now carries what is left and the cover it gives at last month's
       trade, and the card names the line that is about to run out before the month that it does. */
    /* the shelf the ledger wrote last month is the shelf that exists; the venture's static catalogue carries no stock */
    /* v567 - THE SHELF ON THE CARD IS THE SHELF HE OWNS. This read last month's row first, and that row's stock is the
       stock the settle consumed, so a shop with 906 on the shelf printed "On the shelf 0" the moment he ordered. The
       live shelf comes first now; the settled row is the fallback for a business that has none. */
    const liveShelf = biz.shelf && biz.shelf[i.id] != null ? Number(biz.shelf[i.id]) : null;
    const onShelf = Math.max(0, Number(liveShelf != null ? liveShelf : (sold && sold.stock != null ? sold.stock : i.stock)) || 0);
    const soldUnits = sold ? Number(sold.units) || 0 : 0;
    const expired = sold ? Number(sold.expired) || 0 : 0;
    const cover = soldUnits > 0 ? onShelf / soldUnits : null;
    /* the cover printed is the cover the shelf gives him now, after any order has landed, and it says so */
    /* Batch57 audit: stock left is an estimate from last month's
       trade, so it reads in whole days, never "about 38.1 days",
       and one day is singular. An empty shelf says no stock left,
       not about 0 days; under a day says so in words. */
    const coverDaysRaw = cover === null ? null : onShelf / (soldUnits / 30.4);
    const coverDays = coverDaysRaw === null ? null : Math.round(coverDaysRaw);
    const coverWords = coverDaysRaw === null ? ''
      : onShelf <= 0 ? ` · no stock left at last month's trade`
      : coverDaysRaw < 1 ? ` · less than a day of stock left at last month's trade`
      : ` · about ${coverDays} day${coverDays === 1 ? '' : 's'} of stock left at last month's trade`;
    const shelfLine0 = (onShelf > 0 || expired > 0 || soldUnits > 0)
      ? `<span>On the shelf <b>${esc(onShelf.toLocaleString('en-US'))}</b>${coverWords}${expired > 0 ? ` · <b>${esc(String(expired))}</b> spoiled last month` : ''}</span>`
      : '';
    const shelfLine = shelfLine0;
    /* v566 - AN ORDER HE CAN PLACE, priced before he commits: what it costs and the cover it buys. */
    /* the order is offered wherever the shop actually sells these lines, which includes a roastery showing a cafe's
       menu: its prices stay read-only, its shelf does not */
    const orderBtns = (opts.readOnly === true) ? '' : [7, 30].map(d => {
      const q = shelfOrderQuote(S, biz, i.id, d);
      if (!q.ok) return '';
      return `<button class="btn btn-sm" data-action="catalog-shelf-order" data-biz="${esc(biz.id)}" data-item="${esc(i.id)}" data-days="${d}">Order ${d} days of ${esc(String(i.label).toLowerCase())} · ${money(q.cost)} for ${Math.round(Number(q.units) || 0).toLocaleString('en-US')} items</button>`;
    }).join('');
    const best = last && last.bestSellerId === i.id;
    const priceStr = price.toFixed(2);
    return `<div class="prod-row${best ? ' prod-best' : ''}" data-item="${esc(i.id)}">
      <div class="prod-name"><strong>${esc(i.label)}</strong>${best ? '<span class="prod-tag">Best seller</span>' : ''}</div>
      <div class="prod-nums"><span>Cost <b>${num2(cost)} ${esc(curCode)}</b></span><span>Profit left <b>${margin}%</b></span><span>Sold last month <b>${sold ? esc(sold.units >= 10 ? Math.round(sold.units).toLocaleString('en-US') : (Math.round(sold.units * 10) / 10).toString()) : (legacy ? 'not recorded' : 'none yet')}</b></span></div>
      ${shelfLine ? `<div class="prod-nums">${shelfLine}</div>` : ''}
      ${orderBtns ? `<div class="prod-order" style="display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 6px">${orderBtns}</div>` : ''}
      ${readOnly ? '' : `<div class="prod-price"><label>Price ${esc(curCode)}<input type="number" inputmode="decimal" step="any" min="0" value="${esc(priceStr)}" data-catalog-price="${esc(i.id)}" aria-label="${esc(i.label)} price"></label><button class="btn btn-sm" data-action="biz-catalog-price" data-biz="${esc(biz.id)}" data-item="${esc(i.id)}">Set</button></div>`}
    </div>`;
  });
  /* Batch53 audit folded product cards after five; batch57 audit
     counted the settled page again at 417-459 visible words,
     because each card is big (cost, shelf, two order buttons and
     a price box, about 55 words). Three cards stay in sight; the
     rest fold under one More products head with their count and
     cheapest price, every card and button inside. Folding one
     card alone is not worth its head, so a list of four or fewer
     stays flat. */
  const rows = rowList.length >= 5
    ? rowList.slice(0, 3).join('')
      + `<details class="tap-section" data-panel="prod-more-items"><summary><span>More products (${rowList.length - 3})</span><span class="hud-pill">from ${money(Math.min(...itemPrices.slice(3)))} · tap to open</span></summary>${rowList.slice(3).join('')}</details>`
    : rowList.join('');
  const lines = last && Array.isArray(last.capacity) ? last.capacity.map(x => `<div class="biz-alert">${esc(biz.mode === 'part_time' && Number(last.profit) < 0 ? String(x.line).replace(/, so hire an? [^.]*\.$/, ', but this month is already losing money, so fix the month before you hire.') : x.line)}</div>`).join('') : '';
  const total = last ? `<p class="muted prod-total">Sales last month ${money(last.revenue)}, the sum of the items above. Profit before tax ${last.profit < 0 ? '-' : ''}${money(Math.abs(last.profit))} after all costs, goods included.</p>`
    : legacy ? `<p class="muted prod-total prod-legacy">Sales last month ${money(Number(biz.lastPL.revenue) || 0)}. That month was settled before the shop kept an item record, so its items are not stored.</p>`
    : '<p class="muted prod-total">Sales by item appear after the first settled month.</p>';
  /* v560 - THE DOOR IS COMPUTABLE BEFORE A MONTH SETTLES. The chain was only ever read off last month's settle, so a shop
     that had not traded yet showed no door at all and the demand model was invisible until it was too late to act on it.
     When there is no settled month the same month is computed on a throwaway run - same premises, same district, same
     staff, same prices - and the door is read off that. Nothing is written: the ledger the run builds is discarded. */
  const ch = last && last.chain ? last.chain : currentChainFor(S, biz, { year: S.year });
  const limitWords = { staff: 'the roles you have not filled', service: 'what the staff can serve', floor: 'the size of the unit', stock: 'what was on the shelf', people: 'how many people came in' };

  /* v558 - THE DOOR, IN FIVE LINES THE PLAYER CAN MULTIPLY HIMSELF. Every step says where its number came from: the
     street it stands on, the share who come in, what a visit buys, what the staff can serve, and which of those stopped
     the month. A decision's share is named beside the step it moved, so a slice that bought people is visible as people. */
  const pctIn = Math.round((Number(ch?.conversion) || 0) * 100);
  const doorAdd = ch && ch.footfallShare ? Math.round((Number(ch.footfallDay) || 0) - (Number(ch.footfallBase) || 0)) : 0;
  const chainLines = ch ? `<div class="company-chain">${ch.frontage === false
    ? `<p>People who could use it: <strong>${Math.round(ch.wantedUnits || 0).toLocaleString('en-US')}</strong> a month</p>`
    : `<p>People past the door: <strong>${Math.round(ch.footfallDay || 0).toLocaleString('en-US')}</strong> a day${doorAdd ? ` (${Math.round(ch.footfallBase || 0).toLocaleString('en-US')} on the street, ${doorAdd > 0 ? 'plus' : 'less'} ${Math.abs(doorAdd).toLocaleString('en-US')} from this month's decisions)` : ''}</p><p>Came in: <strong>${Math.round(ch.visitsDay || 0).toLocaleString('en-US')}</strong> a day, ${pctIn} in every 100 who passed</p>`}<p>Average visit: <strong>${Math.round((Number(ch.ticket) || 1) * 10) / 10}</strong> items</p><p>Staff can serve: <strong>${Math.round(ch.serviceUnits || 0).toLocaleString('en-US')}</strong> items a month</p><p>Sold: <strong>${Math.round(ch.unitsMonth || 0).toLocaleString('en-US')}</strong> items${ch.lostUnits ? ` (the door brought buyers for ${Math.round(ch.wantedUnits || 0).toLocaleString('en-US')}, the staff could not make the rest)` : ''}</p>${ch.itemsPerHour ? `<p>Items an hour, one person: <strong>${ch.itemsPerHour}</strong></p>` : ''}${ch.peakVisits != null ? `<p>Busiest hour: <strong>${ch.peakVisits}</strong> people</p><p>Served in that hour: <strong>${ch.peakServed}</strong></p>` : ''}${ch.queueLost ? `<p>Lost to the queue: <strong>${Math.round(ch.queueLost).toLocaleString('en-US')}</strong> items</p>` : ''}${last && last.chain ? `<p>The limit last month: <strong>${limitWords[ch.limit] || ch.limit || 'not settled yet'}</strong></p>` : ''}${ch.conversionCapped ? `<p class="muted">The door already takes ${pctIn} in every 100 of the people who pass, the most a shop front does. A decision that raises that share cannot sell more until fewer people come in.</p>` : ''}</div>` : '';
  /* v559 - A LEVER AND ITS NUMBER. The card printed a sentence about each slice; the rule is that no prose explains a
     number on a player's screen, so each row is the lever's name and the figure it moved, and a slice with no figure
     has no row. A month settled before the figures existed keeps its notes. */
  const figs = last && Array.isArray(last.decisionFigures) ? last.decisionFigures : [];
  const decisionLines = figs.length
    ? `<div class="company-chain">${figs.map(f => `<p>${esc(f.lever)} <strong>${esc(f.value)}</strong></p>`).join('')}</div>`
    : (last && Array.isArray(last.decisionNotes) && last.decisionNotes.length
      ? `<div class="company-chain"><p><strong>What this month's decisions did</strong></p>${last.decisionNotes.map(n => `<p class="muted">${esc(n)}</p>`).join('')}</div>` : '');
  const monthNotes = [];
  if (last && last.moveLostTrade) monthNotes.push('This business moved address this month. It served nobody while it was fitted out, and the rent and the wages still ran.');
  if (last && last.goodsShortfall && Number(last.goodsShortfall.needed) > 0) monthNotes.push(last.goodsShortfall.note);
  const monthLines = monthNotes.length
    ? `<div class="company-chain"><p><strong>Why the month went the way it did</strong></p>${monthNotes.map(n => `<p class="muted">${esc(n)}</p>`).join('')}</div>` : '';
  /* v572 - AN EMPTY SHELF IS A FIGURE, NOT A SENTENCE: what the month sells and what that costs in takings. */
  const emptyShelf = emptyShelfMonth(S, biz);
  const emptyFigure = !readOnly && emptyShelf.empty
    ? `<div class="biz-alert"><strong>0 units</strong> · about ${esc(aboutMoney(emptyShelf.worth, S.country))} of takings lost this month while the shelf is empty</div>`
    : '';
  return `<section class="prod-card">${supplierLineHtml(biz)}<h4>Products &amp; services</h4>${emptyFigure}${chainLines}${decisionLines}${monthLines}<p class="muted">${readOnly ? 'What this business sells. The month is settled from what comes through the door, so these are shown and not set.' : 'Cost is what one unit costs you. Price moves change how many customers buy: dearer sells fewer, cheaper sells more. Profit left is on goods cost only, before wages and rent.'}</p>${lines}${rows}${total}</section>`;}

/* ---------------------------------------------------------------- *
   One price system. Cafe and software studio used to carry the older three-item price list (biz.prices, Coffee / Tea /
   Sandwich and the product names), whose high and low prices multiplied revenue in the operations settlement. The
   catalogue replaces it. A saved business that had moved an old price keeps the move: it becomes the multiplier on the
   items it stood for (coffee and tea: the drinks, sandwich: the pastries; for software every old item stands for the
   whole studio, taken as their geometric mean), then the old list is put back to standard and flagged done.
   ---------------------------------------------------------------- */
export const DRINK_IDS = ['espresso', 'americano', 'cappuccino', 'latte', 'mocha'];
export const PASTRY_IDS = ['croissant', 'cake_slice'];
export function migrateLegacyPrices(biz) {
  if (!biz || !hasCatalog(biz.typeId) || biz.catalogMigrated) return false;
  const ratios = {};
  for (const [id, p] of Object.entries(biz.prices || {})) {
    const std = Number(p && p.standard), price = Number(p && p.price);
    if (std > 0 && price > 0 && Math.abs(price / std - 1) > 1e-9) ratios[id] = price / std;
  }
  const geo = list => list.length ? Math.exp(list.reduce((a, r) => a + Math.log(r), 0) / list.length) : 1;
  const apply = (ids, m) => { if (Math.abs(m - 1) < 1e-9) return; for (const id of ids) if (!(biz.catalogPriceMult && biz.catalogPriceMult[id])) setItemPriceMult(biz, id, m); };
  const moved = Object.entries(ratios);
  if (moved.length) {
    if (biz.typeId === 'cafe') {
      apply(DRINK_IDS, geo([ratios.coffee, ratios.tea].filter(Boolean)));
      apply(PASTRY_IDS, ratios.sandwich || 1);
    } else {
      const all = getVentureCatalog(biz.typeId).items.map(i => i.id);
      apply(all, geo(moved.map(([, r]) => r)));
    }
  }
  for (const p of Object.values(biz.prices || {})) if (p && Number(p.standard) > 0) p.price = p.standard;
  biz.catalogMigrated = true;
  return moved.length > 0;
}

/* v556 - WHAT ONE ITEM SELLS FOR, the figure the card prints, so a district table can be priced at the shop's own
   ticket instead of a default. A live shop answers from its own catalogue (unit-weighted, so the items it actually
   sells carry the weight). A venture that has not launched yet answers from its catalogue at this country's prices. */
export function shopTicketLocal(S, bizOrTypeId) {
  const biz = bizOrTypeId && typeof bizOrTypeId === 'object' ? bizOrTypeId : null;
  const typeId = biz ? biz.typeId : (typeof bizOrTypeId === 'string' ? bizOrTypeId : null);
  const items = biz && Array.isArray(biz.catalog?.items) ? biz.catalog.items.filter(i => i && Number(i.price) > 0) : [];
  if (items.length) {
    const weighted = items.every(i => Number(i.baselineUnitsPerMonth) > 0);
    const w = i => weighted ? Number(i.baselineUnitsPerMonth) : 1;
    const sum = items.reduce((n, i) => n + Number(i.price) * w(i), 0);
    const den = items.reduce((n, i) => n + w(i), 0);
    if (sum > 0 && den > 0) return Math.round(sum / den);
  }
  /* A type with no catalogue of its own sells another venture's goods: a roastery sells the cafe's coffee. */
  const ALIAS = { roastery_chain: 'cafe' };
  const priceType = ALIAS[typeId] || typeId;
  const cat = priceType ? getVentureCatalog(priceType) : null;
  if (!cat || !Array.isArray(cat.items) || !cat.items.length) return 0;
  const rows = cat.items.filter(i => Number(i.priceUsd2026) > 0);
  const den = rows.reduce((n, i) => n + Math.max(1, Number(i.baselineUnitsPerMonth) || 1), 0);
  if (!den) return 0;
  /* The same conversion the card prices its items with: shelf goods at the exchange rate, food and drink at the price
     level, everything else at the cost level. */
  const localOf = usd => (priceType === 'retail' || priceType === 'retail_shop' || priceType === 'ecommerce')
    ? convertCurrency(usd, 'usa', S.country, S.year)
    : ((priceType === 'cafe' || priceType === 'restaurant' || priceType === 'bakery') ? eraUsdPrice(usd, S.country, S.year) : eraUsdCost(usd, S.country, S.year));
  const sum = rows.reduce((n, i) => n + localOf(i.priceUsd2026) * Math.max(1, Number(i.baselineUnitsPerMonth) || 1), 0);
  return Math.round(sum / den);
}

/* What a hire that does not serve the door actually does, in the engine's own figures. */
function supportRoleLine(biz, pl, role, n) {
  const r = String(role || '').toLowerCase();
  const revenue = Math.round(Number(pl && pl.revenue) || 0);
  if (r === 'cleaner') {
    const hygiene = Math.round(Number(biz.hygiene ?? 80));
    return `Does not serve the door. It keeps the shop clean: hygiene is ${hygiene} out of 100, and below 35 the month loses 15% of its sales.`;
  }
  if (r === 'security') {
    return `Does not serve the door. It stands between the till and a robbery: ${robberySentence(biz, pl)}. The odds and the size are design figures, not a survey.`;
  }
  if (r === 'manager') {
    const hours = Math.round(Number(hoursNeededForMode(biz.mode)) || 0);
    return hours > 0
      ? `Does not serve the door. It runs the shop so you do not work its ${n(hours)} hours a month yourself.`
      : 'Does not serve the door. It runs the shop so you do not work its hours yourself.';
  }
  return 'Does not serve the door, and nothing in the month reads this job yet: no sales and no cost line of its own beyond the wage.';
}

/* v602 - THE COURIER, AND WHY A DRIVER IS WORTH HIRING. A shop that runs the delivery channel without a driver on the
   payroll pays a courier out of every month's takings. The fee is a share of what the deliveries bring in, so it grows with
   the delivery trade and a driver's flat wage beats it once the trade is real: at 40%, a driver paid 470 EGP a month pays
   for himself above 1,175 EGP of deliveries a month, and on a shop taking 33,893 the delivery channel brings about 5,084,
   so the fee would be about 2,034 against his 470. A driver on the payroll removes the fee and the wage takes its place. */
export const COURIER = {
  share: 0.40,
  basis: 'Estimate: a courier keeps about 40% of what a delivery brings in. Egyptian delivery platforms charge restaurants high-teens to low-thirties per cent, and a per-drop courier costs more, so this sits at the top of that range. No single published per-drop rate exists.'
};
export function courierFeeFor(biz) {
  if (!biz) return 0;
  const delivery = (biz.decisionEffects || []).find(e => e && e.decisionId === 'food_launch_delivery' && Number(e.monthsLeft) > 0);
  if (!delivery) return 0;
  if ((biz.staff || []).some(e => String(e && e.role || '').toLowerCase() === 'driver')) return 0;
  return Math.max(0, Math.round((Number(delivery.monthlyRevenue) || 0) * COURIER.share));
}

/* v891 - ONE RULE FOR THE ROBBERY, THREE READERS. These two helpers and the inline copy in supportRoleLine were the same
   arithmetic in three places, and the engine's copy was charged on a different base from the card's. They now read
   robberyRisk (businessSafety.js), which is the one the month charges. */
function robberySentence(biz, pl) {
  const n = v => Math.round(Number(v) || 0).toLocaleString('en-US');
  const r = robberyRisk(biz, Number(pl && pl.revenue) || 0);
  return `safety ${n(r.safety)} out of 100. A robbery happens about once in ${n(r.monthsBetween)} months and takes about ${aboutMoney(r.loss, biz.figuresCurrency || biz.country)} of a month's takings, so it costs about ${aboutMoney(r.expected, biz.figuresCurrency || biz.country)} a month on average`;
}

/* v657 - the shop's recipe factor: each item's recipeValueFactor weighted by its share of the mix. Shops with no input ledger read 1. */
function recipeFactorOf(biz, items) {
  if (!biz.inputs) return 1;
  let w = 0, f = 0;
  for (const it of items) { const x = Math.max(0.01, it.weight || 1); w += x; f += x * recipeValueFactor(biz, it.id); }
  return w > 0 ? f / w : 1;
}
