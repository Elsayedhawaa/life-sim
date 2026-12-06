/* v748 - THE SHOP'S ITEM IS THE CATALOGUE'S ITEM, PRICE AND COST BOTH. The niche's cost factor (a share of the price) is a way of
   filling a gap; where the catalogue carries what the good costs to buy, the factor must not replace it. Egypt read 26.08 against
   the catalogue's 29.64 before this, which is the same fault v728 fixed for the unit cost in another place. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {shopItemPriceLocal}=await import('../src/data/shopPricing.js');

function niche(country) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  /* v764 - BRIEF 0 IS THE HOUSEHOLD SHOP. v757 made the household catalogue the property of one brief, Everyday essentials, and left
     Specialist gifts and Electronics on the month they had with shopCataloguePendingV757. This test's subject is the shop whose item IS
     the catalogue's item, which is brief 0; asking for brief 1 was asking a different trade whether it wears the catalogue's price. */
  companyAction(s, b, 'niche', 0);
  return b.enterprise;
}

for (const c of ['usa', 'gbr', 'deu', 'egy']) {
  test(c + ': the shop is priced and costed from its catalogue', () => {
    const sp = shopItemPriceLocal(c, 2026), t = niche(c);
    assert.equal(t.price, sp.price, c + ': the price is the catalogue\'s, to the piastre');
    assert.equal(t.unitCost, sp.cost, c + ': and the cost is the catalogue\'s, not a share of the price');
    assert.ok(t.unitCostFromRow, c + ': the month can see the cost came from a row');
  });
}

test('a trade without a catalogue row still uses its niche factor', () => {
  const s = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_hospitality', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 1);
  assert.ok(!b.enterprise.unitCostFromRow, 'no catalogue row, so nothing claims the cost came from one');
  assert.ok(b.enterprise.unitCost > 0, 'and the factor still fills the gap');
});
