// w427 - v413: era-aware shopping depth. ONE price function (eraPriceLocal in
// economyEngine) feeds the card, the charge, compare/wishlist and the
// wear-out repair/parts quotes; launch premium +15% only for launch-driven
// electronics (TUNED); final-year clearance -20% (TUNED); discontinued
// models repair at 1.25x (TUNED, scarce parts); lifecycle chips and the era
// filter use only real yearFrom/yearTo data.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { SHOP_MEGA_CATALOG } from '../src/data/megaCarsAndShop.js';
import { formatMoney } from '../src/data/countries.js';
import { convertCurrency } from '../src/data/economy.js';
import { eraPriceLocal, SHOP_LAUNCH_PREMIUM_PCT, SHOP_CLEARANCE_PCT } from '../src/systems/economyEngine.js';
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

/* 2. launch premium: electronics only, launch year only */
{
  const S = fresh(2024);
  const expected = Math.max(5, Math.round(convertCurrency(launch.priceUsd2026 * (1 + SHOP_LAUNCH_PREMIUM_PCT / 100), 'usa', S.country, S.year)));
  assert.equal(eraPriceLocal(S, launch), expected, 'launch-year phone pays the novelty premium');
  S.year = 2025;
  assert.equal(eraPriceLocal(S, launch), base(S, launch), 'same phone next year: no premium');
  /* an essentials item launching this year never pays a novelty premium */
  const soap = SHOP_MEGA_CATALOG.find(i => i.category === 'essentials' && i.yearFrom <= 2024 && i.yearTo >= 2024);
  soap && assert.equal(eraPriceLocal(S, soap), base(S, soap), 'essentials have no launch pricing');
  const essLaunch = SHOP_MEGA_CATALOG.find(i => i.category === 'essentials' && i.yearFrom === 2024);
  if (essLaunch) assert.equal(eraPriceLocal(fresh(2024), essLaunch), base(fresh(2024), essLaunch), 'even a brand-new essentials item: no premium');
}

/* 3. final-year clearance, every category */
{
  const S = fresh(2024);
  const expected = Math.max(5, Math.round(convertCurrency(ending.priceUsd2026 * (1 - SHOP_CLEARANCE_PCT / 100), 'usa', S.country, S.year)));
  assert.equal(eraPriceLocal(S, ending), expected, 'final-year phone clears at -20%');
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
  assert.ok(html.includes(`NEW IN 2024`), 'the era filter offers the launch view');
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

console.log('w427 ok - era pricing: one price function, launch premium (electronics only), clearance, scarce-parts repair, real-data chips and filters');
