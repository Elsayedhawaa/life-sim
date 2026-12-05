// w427 - v413: era-aware shopping depth. ONE price function (eraPriceLocal in
// economyEngine) feeds the card, the charge, compare/wishlist and the
// wear-out repair/parts quotes. The catalog anchor IS the item's real launch
// price (iPhone 16 799 = real 2024 launch), so there is NO launch markup;
// final-year clearance -20% (TUNED); discontinued models repair at 1.25x
// (TUNED, scarce parts); lifecycle chips and the era filter use only real
// yearFrom/yearTo data. Prices are asserted as literal dollars, not derived
// from the same constants the code uses, so a reintroduced markup fails.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { formatMoney } from '../src/data/countries.js';
import { convertCurrency } from '../src/data/economy.js';
import { eraPriceLocal } from '../src/systems/economyEngine.js';
import { purchaseShopCatalogItem, shopItemPriceLocal } from '../src/systems/completeLifeSystems.js';
import { repairCostLocal, repairScarcityFactor, SCARCE_PARTS_MULT } from '../src/systems/shopWearOut.js';
import { renderLifestyleTabHtml } from '../src/ui/views.js';

const fresh = (year = 2024) => {
  const S = createNewLifeState({ seed: 7, country: 'usa', birthYear: 1990, gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 34; S.money.cash = 5000000;
  return S;
};
const cat = id => SHOP_MEGA_CATALOG.find(i => i.id === id);
const base = (S, item) => Math.max(5, Math.round(convertCurrency(item.priceUsd2026, 'usa', S.country, S.year)));

const launch = SHOP_MEGA_CATALOG.find(i => i.yearFrom === 2024 && i.category === 'phone' && i.yearTo > 2024);
const ending = SHOP_MEGA_CATALOG.find(i => i.yearTo === 2024 && i.yearFrom < 2024 && i.category === 'phone');
const mid = SHOP_MEGA_CATALOG.find(i => i.yearFrom < 2020 && i.yearTo > 2026 && i.category === 'furniture');
assert.ok(launch && ending && mid, 'launch / final-year / mid-life fixtures exist');

/* 1. the base conversion is unchanged for mid-life items */
{
  const S = fresh();
  assert.equal(eraPriceLocal(S, mid), base(S, mid), 'mid-life item: era price = plain CPI conversion');
}

/* 2. NO launch markup: the anchor IS the launch price. Literal dollars, not
   a constant-derived expectation - a reintroduced +15% must fail here.
   iPhone 16: 799 is the real 2024 launch price; MicroTAC: 2495 the real
   1989 price. */
{
  assert.equal(launch.name, 'iPhone 16', 'launch fixture is the iPhone 16');
  assert.equal(launch.priceUsd2026, 799, 'catalog anchor is the real 2024 launch price');
  const S = fresh(2024);
  assert.equal(eraPriceLocal(S, launch), 799, 'iPhone 16 in 2024 = 799 USD, the real number - no launch markup');
  assert.equal(formatMoney(eraPriceLocal(S, launch), 'usa'), '799 USD', 'the money string the card prints is 799 USD');
  S.year = 2025;
  assert.equal(eraPriceLocal(S, launch), 799, 'next year: still the anchor, still 799');
  /* a non-electronics item in its own launch year pays a plain price */
  const furn = SHOP_MEGA_CATALOG.find(i => i.category === 'furniture' && /Mah Jong/.test(i.name) && i.yearFrom === 1971);
  assert.ok(furn, 'furniture fixture exists');
  const S2 = fresh(furn.yearFrom);
  assert.equal(eraPriceLocal(S2, furn), furn.priceUsd2026, `launch-year furniture (${furn.name}) pays its plain price, no markup`);
}

/* 3. final-year clearance: literal 639 for the iPhone 13 (799 - 20%), the
   real end-of-run direction (Apple sold it for $599 in 2024) */
{
  assert.equal(ending.name, 'iPhone 13', 'final-year fixture is the iPhone 13');
  assert.equal(ending.priceUsd2026, 799, 'iPhone 13 anchor is its real 2021 launch price');
  const S = fresh(2024);
  assert.equal(eraPriceLocal(S, ending), 639, 'iPhone 13 in its final year clears at 639 USD');
  assert.equal(formatMoney(eraPriceLocal(S, ending), 'usa'), '639 USD', 'the card money string is 639 USD');
  const S0 = fresh(2023);
  assert.equal(eraPriceLocal(S0, ending), 799, 'the year before: full 799, no clearance');
}

/* 4. end to end, no drift: card price === charge === quote base */
{
  const S = fresh(2024);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopQuery: launch.name });
  const priceTxt = formatMoney(eraPriceLocal(S, launch), S.country);
  assert.ok(html.includes(`<div class="shop-price">${priceTxt}</div>`), 'the card shows the era price');
  const cashBefore = S.money.cash;
  const bought = purchaseShopCatalogItem(S, launch.id, 'cash');
  assert.ok(bought.ok, bought.msg);
  assert.equal(cashBefore - S.money.cash, eraPriceLocal(S, launch), 'the charge matches the card to the unit');
  /* the wear-out quotes read the same price */
  const inv = S.inventory[0];
  S.year = 2024; S.month = 6;
  inv.boughtYear = 2020; inv.boughtMonth = 1; /* wear it into the failing band */
  const eraNow = shopItemPriceLocal(S, launch);
  const quote = repairCostLocal(S, inv);
  const cond = (await import('../src/systems/shopWearOut.js')).shopItemCondition(S, inv);
  const expectedQuote = Math.max(5, Math.round(eraNow * 0.3 * (70 - cond) / 70 * repairScarcityFactor(S, launch)));
  assert.equal(quote, expectedQuote, 'repair quote is built from the same era price');
}

/* 5. scarcity: discontinued models repair at 1.25x, sane against new price,
   and a missing yearTo never crashes */
{
  const S = fresh(2024);
  assert.equal(repairScarcityFactor(S, ending), 1, 'still in production: no scarcity');
  S.year = ending.yearTo + 1;
  assert.equal(repairScarcityFactor(S, ending), SCARCE_PARTS_MULT, 'discontinued: scarce parts');
  const inv = { id: 'inv_old', catalogId: ending.id, name: 'Old phone', category: 'phone', boughtYear: ending.yearTo - 4, boughtMonth: 1, valueLocal: 500 };
  S.inventory = [inv];
  const quote = repairCostLocal(S, inv);
  const newPrice = eraPriceLocal(S, ending);
  assert.ok(quote <= Math.round(newPrice * 0.4), `discontinued repair (${quote}) stays sane against a new unit (${newPrice})`);
  /* no yearTo data: no scarcity, no crash */
  assert.equal(repairScarcityFactor(S, { id: 'x' }), 1, 'missing yearTo is safe');
  assert.equal(repairScarcityFactor(S, null), 1, 'missing catalog entry is safe');
}

/* 6. lifecycle chips and the era filter show real data only */
{
  const S = fresh(2024);
  const html = renderLifestyleTabHtml(S, { lifeSub: 'shop' });
  assert.ok(html.includes('New this year'), 'launch chip renders');
  assert.ok(html.includes('Final year · clearance'), 'final-year chip renders');
  assert.ok(html.includes(`>New this year</option>`), "the era filter offers the launch view");
  const newOnly = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopEra: 'new' });
  const ids = [...newOnly.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids.length > 0, 'the new filter finds launch items');
  for (const id of ids) assert.equal(cat(id).yearFrom, 2024, `${id}: new filter only shows launch items`);
  const endOnly = renderLifestyleTabHtml(S, { lifeSub: 'shop', shopEra: 'ending' });
  const ids2 = [...endOnly.matchAll(/data-shop-item="([^"]+)"/g)].map(m => m[1]);
  assert.ok(ids2.length > 0, 'the ending filter finds final-year items');
  for (const id of ids2) assert.equal(cat(id).yearTo, 2024, `${id}: ending filter only shows final-year items`);
  assert.ok(html.includes(`${SHOP_MEGA_CATALOG.filter(i => i.yearFrom <= 2024 && i.yearTo >= 2024 && i.yearFrom === 2024).length} new`), 'the header counts this year\'s launches');
}

console.log('w427 ok - era pricing: one price function, no launch premium (anchor IS the launch price), clearance, scarce-parts repair, real-data chips and filters');
