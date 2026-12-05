/* v674g - A SHOP STOCKS WHAT THE COUNTRY HAS, IN THE YEARS IT HAD IT.

   The catalogue is global; the shop is not. Before this, every brand was on the shelf in every country in every year, so a
   1997 Cairo flat could furnish itself from IKEA (Egypt, 26 Nov 2013), West Elm (never in Egypt) and CB2 (never in Egypt), and
   a 1995 Tokyo flat from an IKEA that had withdrawn from Japan in 1987 and did not return until 2006.

   SHOP_BRAND_PRESENCE carries the countries each real retailer traded in and the spans it was there; a house brand has no
   entry and stays everywhere, because that is what a house brand means. The shop list, the comparison list, the shopkeeper's
   category median and the purchase guard all ask the same helper, so a stale button cannot buy what the shelf does not hold.

   Sources are in the comment above the table. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  SHOP_MEGA_CATALOG, SHOP_BRAND_PRESENCE, SHOP_PLACELESS_BRANDS, SHOP_UNSOURCED_RETAIL_BRANDS, brandStockedIn, shopAvailableIn
} from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem } from '../src/systems/completeLifeSystems.js';

/* ---- the table says what the sources say ---- */
assert.equal(brandStockedIn('IKEA', 'egy', 1998), false, 'IKEA was not in Egypt in 1998');
assert.equal(brandStockedIn('IKEA', 'egy', 2013), true, 'and opened there on 26 Nov 2013');
assert.equal(brandStockedIn('IKEA', 'egy', 2012), false, 'so not the year before');
assert.equal(brandStockedIn('IKEA', 'jpn', 1980), true, 'IKEA was in Japan from 1974');
assert.equal(brandStockedIn('IKEA', 'jpn', 1995), false, 'v674g: and gone between 1987 and 2006');
assert.equal(brandStockedIn('IKEA', 'jpn', 2010), true, 'and back from 2006');
assert.equal(brandStockedIn('IKEA', 'bra', 2026), false, 'no IKEA store in Brazil yet');
assert.equal(brandStockedIn('IKEA', 'sau', 1983), true, 'Saudi Arabia from 1983');
assert.equal(brandStockedIn('West Elm', 'usa', 2001), false, 'West Elm was founded in 2002');
assert.equal(brandStockedIn('West Elm', 'can', 2008), true, 'Canada from October 2008');
assert.equal(brandStockedIn('West Elm', 'gbr', 2013), true, 'UK from December 2013');
assert.equal(brandStockedIn('West Elm', 'egy', 2026), false, 'and never in Egypt');
assert.equal(brandStockedIn('CB2', 'can', 2011), false, 'CB2 opened in Canada in January 2012');
assert.equal(brandStockedIn('CB2', 'can', 2012), true, 'and not before');
assert.equal(brandStockedIn('CB2', 'egy', 2026), false, 'CB2 has never traded in Egypt');

/* a house brand is placeless: everywhere, every year */
assert.equal(brandStockedIn('Home basics', 'egy', 1960), true, 'a house brand is not placed');
assert.equal(brandStockedIn('Home basics', 'bra', 2026), true, 'or dated');
assert.equal(brandStockedIn('Bespoke', 'egy', 1997), true, 'nor is a bespoke commission');

/* ---- the catalogue cannot grow an ungated retailer ---- */
const furnitureBrands = [...new Set(SHOP_MEGA_CATALOG.filter(r => r.category === 'furniture').map(r => r.brand))];
for (const brand of furnitureBrands) {
  const known = SHOP_BRAND_PRESENCE[brand] || SHOP_PLACELESS_BRANDS.has(brand) || SHOP_UNSOURCED_RETAIL_BRANDS.has(brand);
  assert.ok(known, brand + ' is a real retailer with no presence entry and no place on the unsourced list');
}

/* ---- what the gate takes off his shelf ---- */
/* The year question belongs to shopAvailableIn, the helper the shelf, the comparison list and the guard all read (the noDate change
   put it there), and the country question belongs to brandStockedIn. This test keeps no year logic of its own, so the two helpers
   cannot drift apart from what the shop does. */
const stocked = (country, year) => SHOP_MEGA_CATALOG
  .filter(r => r.category === 'furniture' && shopAvailableIn(r, year) && brandStockedIn(r.brand, country, year));
const ungated = year => SHOP_MEGA_CATALOG.filter(r => r.category === 'furniture' && shopAvailableIn(r, year));
/* Re-derived on the rebase onto d3c64e02, not a fault fixed. This test was cut on 7bf00df2, where the 1998 furniture pool was 241
   rows and sixteen of them were IKEA, so the gate took sixteen off the shelf (241 to 225). The era patch that landed as d3c64e02
   dated the IKEA rows by their real launch years, so seventeen of the eighteen are now out of a 1998 shop on the year filter alone
   and this gate takes the last one: the live 1998 Egyptian furniture shelf is 218 rows and this commit makes it 217. The rule and
   the table are unchanged; only the base's dates moved. */
assert.equal(ungated(1998).length - stocked('egy', 1998).length, 1, 'v674g: the last IKEA row leaves the 1998 Egyptian shop');
assert.ok(!stocked('egy', 1998).some(r => r.brand === 'IKEA'), 'and none of them is left on the shelf');
assert.equal(stocked('usa', 1998).length, ungated(1998).length, 'a 1998 American shop loses nothing');
assert.equal(ungated(2026).length - stocked('egy', 2026).length, 8, 'a 2026 Egyptian shop loses the eight West Elm and CB2 rows');
/* Japan's gap is in the table and asserted above; it takes nothing off a 1995 Tokyo shelf because no IKEA row in the catalogue is
   dated before 2000 (the rows are post-2000 products), so the gap is a guard for the day an older row is added, not a subtraction today. */
assert.equal(ungated(1995).length - stocked('jpn', 1995).length, 0, 'the Japan gap holds in the table and takes nothing off a 1995 shelf');

/* ---- and the purchase guard refuses what the shelf does not hold ---- */
function egyptLife(year) {
  const S = createNewLifeState({ country: 'egy', seed: 674 });
  ensureExtendedState(S);
  S.year = year; S.month = 8; S.player.age = Math.max(18, year - 1971); S.money.cash = 1e7;
  return S;
}
const malm = SHOP_MEGA_CATALOG.find(r => r.id === 'sh_422');
assert.equal(malm.brand, 'IKEA', 'the MALM bed is an IKEA row');
{
  const S = egyptLife(1998);
  const refused = purchaseShopCatalogItem(S, 'sh_422', 'cash');
  assert.equal(refused.ok, false, 'v674g: no 1998 Cairo shop sells a MALM bed');
  assert.match(refused.msg, /No shop here stocks IKEA in 1998/, 'and says why: ' + refused.msg);
  const allowed = purchaseShopCatalogItem(egyptLife(2015), 'sh_422', 'cash');
  assert.equal(allowed.ok, true, 'the same bed is on the shelf once IKEA is in the country: ' + allowed.msg);
}

console.log('v674g: a shop stocks what the country has, in the years it had it - OK');
