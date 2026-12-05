// v484: a saved price move survives the catalogue migration, for every wired venture. A legacy price list at 1.2 must
// reach the catalogue items and the settled month, once, on a restaurant and a gym as well as on a bakery and a salon.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, computeBusinessMonth } from '../src/systems/businessEngine.js';
import { catalogItemIds } from '../src/systems/businessCatalog.js';
import { pricingEffectFor } from '../src/systems/businessOperations.js';

/* THE MIGRATION READS THE SAVED LIST BEFORE ANYTHING REWRITES IT. migrateLegacyPrices works out the move from the ratio of
   a saved price to its standard, and pricingEffectFor called ensureOpsState before it. ensureOpsState writes biz.prices
   for the operations catalogue's items, and for a restaurant and a gym those are the same ids the legacy list used, so the
   saved 1.2 was overwritten with the ops default (6/12/24 for a restaurant, 13/26/52 for a gym) before the migration read
   it. The move was dropped in silence, and a player who had moved a restaurant's or a gym's prices lost the move. Bakery
   and salon were unaffected only because their ops ids are bread/pastry/cake and cut/style/colour, so the legacy
   product_0..2 rows survived. Each line below fails if the two calls are ever put back in that order. */
function saved(typeId, itemIds, mult) {
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e9; S.skills.financialIq = 60;
  S.education.degrees = ['cs', 'business'];
  const cr = createBusiness(S, typeId, 'T'); assert.ok(cr.ok, typeId + ' launches: ' + cr.msg);
  const biz = S.career.businesses[0];
  /* the shape a save actually carries: three legacy product rows at the moved price, keyed product_0..2, with the
     catalogue's own ids filled in later by the operations state. */
  biz.prices = Object.fromEntries([0, 1, 2].map(n => ['product_' + n, { price: mult, standard: 1 }]));
  return { S, biz };
}
/* the price the settle charges for one item, in the month after the migration */
function settledPrice(S, biz, itemId) {
  S.month = (S.month % 12) + 1;
  const pl = computeBusinessMonth(S, biz);
  const it = (pl.items || []).find(x => x.id === itemId);
  assert.ok(it, biz.typeId + ' settles ' + itemId + ' from its catalogue');
  return it.price;
}
for (const [typeId, itemId] of [['restaurant', 'dinner_entree'], ['gym', 'membership'], ['bakery', 'bread_loaf'], ['salon', 'womens_cut']]) {
  const ids = catalogItemIds(typeId);
  assert.ok(ids.length > 0, typeId + ' has a catalogue');
  /* what the item costs with no move at all */
  const plain = saved(typeId, ids, 1);
  pricingEffectFor(plain.S, plain.biz);
  const base = settledPrice(plain.S, plain.biz, itemId);
  /* the same shop with a saved 1.2 on every line */
  const moved = saved(typeId, ids, 1.2);
  assert.equal(pricingEffectFor(moved.S, moved.biz).revenueMult, 1, typeId + ': the old list no longer drives revenue');
  for (const id of ids) assert.ok(Math.abs(moved.biz.catalogPriceMult[id] - 1.2) < 1e-9, typeId + ': the saved move reached ' + id);
  const after = settledPrice(moved.S, moved.biz, itemId);
  assert.ok(Math.abs(after - base * 1.2) <= 1, typeId + ': the settled month prices ' + itemId + ' at 1.2 times its default (' + after + ' against ' + base + ')');
  /* carried once, not again on the next call */
  pricingEffectFor(moved.S, moved.biz);
  assert.ok(Math.abs(moved.biz.catalogPriceMult[itemId] - 1.2) < 1e-9, typeId + ': the move is carried once, not again on the next call');
  const again = settledPrice(moved.S, moved.biz, itemId);
  assert.ok(Math.abs(again - after) <= 1, typeId + ': a second migration does not move the price again (' + again + ' against ' + after + ')');
}
console.log('v484 ok');
