/* v676s - THE SHELF LISTS ONLY WHAT THE SHOP STOCKS.

   v674g taught the purchase guard that a retailer's rows are on sale only where and when that retailer traded, but the list
   still printed the whole global catalogue for the year, so a 1998 Cairo shop showed 218 furniture rows and refused one of them
   at the till, and a 2026 Cairo shop showed 248 and refused eight (West Elm and CB2 never traded in Egypt). The list, the header
   count and the "new" badge now read the same stocked set the guard reads: shopAvailableIn for the year, brandStockedIn for the
   country. The guard is not moved or weakened; it stays as the second line, so a row handed straight to it is still refused.

   Measured on his working save (Egypt, furniture shelf): 1990 prints 212 of 212, 1998 prints 217 of 218, 2026 prints 243 of 251.
   RE-MEASURED 5 Dec 2026, after era-c1 0056 brought Egyptian furniture into Egyptian shops in 2002: the 2026 Cairo shelf went from
   240 to 243 because three real rows now exist and are stocked - sh_kilim_sofa "Kilim Kayseri Three-Seat Sofa", sh_kilim_bed
   "Kilim Kayseri Bedroom Set" and sh_hisar_rug "Hisar Machine-Made Rug". They were named one by one against the catalogue before
   this number moved, and the eight West Elm and CB2 rows are still off the shelf.
   1990 loses nothing because the fifteen IKEA rows the era patch had already dated by their real launch years are not on a 1990
   shelf anyway. */
import assert from 'node:assert/strict';
import { openSave } from './fixtures/v676o-his-save.mjs';
import { renderLifestyleTabHtml } from '../src/ui/views.js';
import { SHOP_MEGA_CATALOG, shopAvailableIn, brandStockedIn, shopLaunchedIn } from '../src/data/megaCarsAndShop.js';
import { purchaseShopCatalogItem } from '../src/systems/completeLifeSystems.js';

const S = openSave();
S.activeScene = null; S.sceneQueue = [];
const furniture = SHOP_MEGA_CATALOG.filter(i => i.category === 'furniture');
const stockedIn = (i, y) => shopAvailableIn(i, y) && brandStockedIn(i.brand, S.country, y);
const shelf = (cat, y, extra = {}) => { S.year = y; return renderLifestyleTabHtml(S, Object.assign({ lifeSub: 'shop', shopCat: cat }, extra)); };
const cards = (html) => (html.match(/data-shop-item="/g) || []).length;
const pill = (html) => Number((html.match(/<span class="hud-pill">(\d+) items/) || [])[1]);

/* ---- the header count and the cards are one list, and both are the stocked set ---- */
for (const y of [1990, 1998, 2026]) {
  const html = shelf('furniture', y);
  const expected = furniture.filter(i => stockedIn(i, y)).length;
  assert.equal(cards(html), expected, `${y}: the shelf prints exactly the furniture it stocks`);
  assert.equal(pill(html), expected, `${y}: the header counts exactly the cards on screen`);
  assert.ok(cards(html) < furniture.filter(i => shopAvailableIn(i, y)).length || y === 1990,
    `${y}: and that is fewer than the year alone would have printed`);
}
assert.equal(cards(shelf('furniture', 1990)), 212, '1990: 212 rows, nothing lost - the IKEA rows were already dated out');
assert.equal(cards(shelf('furniture', 1998)), 217, '1998: 218 to 217, the one IKEA row off the shelf');
assert.equal(cards(shelf('furniture', 2026)), 243, '2026: 251 to 243, the eight West Elm and CB2 rows off the shelf');
assert.equal(pill(shelf('furniture', 1998)), 217, '1998 header reads 217, not the 218 the list used to claim');
assert.equal(pill(shelf('furniture', 2026)), 243, '2026 header reads 243');

/* ---- the rows the guard would refuse are not on the shelf at all ---- */
const s98 = shelf('furniture', 1998);
assert.ok(!s98.includes('data-shop-item="sh_449"'), 'the IKEA TERTIAL lamp is not on a 1998 Cairo shelf (IKEA opened in Egypt in 2013)');
const s26 = shelf('furniture', 2026);
for (const id of ['sh_411', 'sh_412', 'sh_419', 'sh_425', 'sh_446', 'sh_411_sig', 'sh_412_sig', 'sh_419_sig']) {
  assert.ok(!s26.includes(`data-shop-item="${id}"`), `${id} is not on a 2026 Cairo shelf (West Elm and CB2 never traded in Egypt)`);
}
assert.ok(s26.includes('data-shop-item="sh_409"'), 'a house brand is still there');

/* ---- the "new" badge counts stocked rows only ---- */
const s02 = shelf('furniture', 2002);
const newAvail = furniture.filter(i => shopAvailableIn(i, 2002) && shopLaunchedIn(i, 2002));
const newStocked = newAvail.filter(i => brandStockedIn(i.brand, S.country, 2002));
/* RE-MEASURED 5 Dec 2026: eleven furniture rows launch in 2002, eight of them a brand Egypt never had (West Elm, and an IKEA row
   the country is not stocked for) and three of them the Egyptian rows era-c1 0056 brought in. The badge counts only what the shelf
   can sell, so it claims exactly those three, and the West Elm launch row is still not on the shelf. */
assert.equal(newAvail.length, 11, '2002: eleven furniture rows launch');
assert.equal(newStocked.length, 3, 'and three of them are stocked in Egypt');
assert.deepEqual(newStocked.map(i => i.id).sort(), ['sh_hisar_rug', 'sh_kilim_bed', 'sh_kilim_sofa'], 'the three Egyptian rows');
const badge = /· (\d+) new/.exec(s02);
assert.ok(badge, 'the header claims the arrivals it can sell');
assert.equal(Number(badge[1]), newStocked.length, 'and the count is the stocked set, not the whole launch list');
assert.ok(!s02.includes('data-shop-item="sh_411"'), 'the West Elm launch row is not on the shelf');

/* ---- the guard is still the second line: a row handed straight to it is refused ---- */
const ikea = SHOP_MEGA_CATALOG.find(i => i.id === 'sh_449');
assert.ok(ikea && !brandStockedIn(ikea.brand, S.country, 1998), 'the row really is unstocked in 1998');
S.year = 1998;
const refused = purchaseShopCatalogItem(S, 'sh_449', 'cash');
assert.equal(refused.ok, false, 'a direct purchase of the IKEA lamp in 1998 is refused');
assert.ok(/IKEA/.test(refused.msg) && /1998/.test(refused.msg), 'and says which shop it could not find');
assert.ok(!S.inventory.some(i => i.catalogId === 'sh_449'), 'nothing lands in the inventory');
const west = purchaseShopCatalogItem(S, 'sh_411', 'cash');
assert.equal(west.ok, false, 'and a West Elm sofa cannot be bought in Cairo in 1998 either');

/* a stocked row still buys, so the guard refuses the brand and not the shop */
const before = S.inventory.length;
const bought = purchaseShopCatalogItem(S, 'sh_409', 'cash');
assert.equal(bought.ok, true, 'a Home basics sofa is on the shelf and can be bought');
assert.equal(S.inventory.length, before + 1, 'and it lands in the inventory');
assert.equal(S.inventory[0].catalogId, 'sh_409', 'as the row that was bought');

console.log('v676s the shop lists only what it stocks: ok');
