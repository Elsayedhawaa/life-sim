/* v757 - THE GATE IS PER BRIEF, NOT PER SECTOR, AND THE NUMBER BEFORE THE LEASE IS THE NUMBER AFTER IT.

   Retail has three briefs and the household catalogue belongs to one of them. With the gate on the sector, a Specialist gifts shop
   sold 82,000 household consumables at 82 cents a month - the convergence turned into slop, and worse than the old shop because it
   looked deliberate. Everyday essentials takes the catalogue; Specialist gifts and Electronics keep the month they had, on the floor
   they had, and their row says a catalogue is pending.

   And the brief now carries the volume of the smallest floor its family offers, which is the unit the desk shows first, so the card
   a player reads before leasing no longer shows 7,540 and then settle at 82,042. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');
const {unitFamiliesFor}=await import('../src/systems/businessPremises.js');
const {shopItemsPerMonth}=await import('../src/data/shopVolume.js');

function shop(country, niche) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', niche);
  const atBrief = { area: b.premises.areaM2, capacity: b.enterprise.capacity, converged: !!b.enterprise.shopConvergedV749, pending: !!b.enterprise.shopCataloguePendingV757 };
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  return { b, atBrief, pl: b.lastPL };
}

test('Everyday essentials takes the household catalogue', () => {
  for (const c of ['usa', 'gbr', 'deu', 'egy']) {
    const { atBrief, pl } = shop(c, 0);
    assert.equal(atBrief.converged, true, c + ': the brief is converged');
    assert.equal(atBrief.area, 250, c + ': on the household floor');
    assert.equal(pl.units, shopItemsPerMonth(250, c), c + ': selling what the floor carries');
  }
});

for (const niche of [1, 2]) {
  test('brief ' + niche + ' keeps the month it had, and says a catalogue is pending', () => {
    for (const c of ['usa', 'gbr', 'deu', 'egy']) {
      const { atBrief, pl } = shop(c, niche);
      assert.equal(atBrief.converged, false, c + ': the gate is closed for this brief');
      assert.equal(atBrief.pending, true, c + ': and the shop says its catalogue is pending');
      assert.equal(atBrief.area, 45, c + ': on the default floor (45 m2 small shop since margin rules sized the brief by its own crew)');
      assert.ok(pl.units > 0 && pl.units <= 1196, c + ': and no more volume than it had: ' + pl.units);
    }
  });
}

test('the number before the lease is the number after it', () => {
  for (const c of ['usa', 'gbr', 'deu', 'egy']) {
    const { atBrief, pl } = shop(c, 0);
    assert.equal(atBrief.capacity, shopItemsPerMonth(250, c), c + ': the brief carries the floor it will lease');
    assert.equal(pl.capacity, atBrief.capacity, c + ': and the settled month agrees with the card');
  }
});

test('the family follows the brief', () => {
  assert.ok(unitFamiliesFor('enterprise_retail', 'usa', 0).some(f => f.id === 'household_shop'), 'brief 0 gets the household floor');
  assert.ok(!unitFamiliesFor('enterprise_retail', 'usa', 1).some(f => f.id === 'household_shop'), 'brief 1 does not');
  assert.ok(!unitFamiliesFor('enterprise_retail', 'usa', 2).some(f => f.id === 'household_shop'), 'nor does brief 2');
});
