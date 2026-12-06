/* v750 - A HOUSEHOLD-GOODS SHOP IS NOT A KIOSK. Every seller rented the shop family, whose smallest unit is 45 square metres, so the
   trade that sells eight household consumables stood in a kiosk and carried a kiosk's stock. A neighbourhood household-goods shop is
   a big floor: Dollar General's annual report says its stores average about 7,500 square feet of selling space (697 square metres),
   with four fifths of them in towns of 20,000 people or fewer. The family is now 250, 500 and 750 square metres, and rent follows
   the metres at the district's sourced per-square-metre asking rent. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
const {UNIT_FAMILIES}=await import('../src/systems/businessPremises.js');
const {createNewLifeState,ensureExtendedState}=await import('../src/core/schema.js');
const {createBusiness}=await import('../src/systems/businessEngine.js');
const {companyAction}=await import('../src/systems/companyLifecycle.js');
const {hireBusinessEmployee}=await import('../src/systems/businessStaff.js');
const {settleHouseholdMonth}=await import('../src/systems/economyEngine.js');
const {shopItemsPerMonth}=await import('../src/data/shopVolume.js');

const family = UNIT_FAMILIES.find(f => f.for.includes('enterprise_retail'));

test('retail rents a household-goods floor, not a shop family kiosk', () => {
  assert.ok(family, 'the trade has a family');
  assert.notEqual(family.id, 'shop', 'and it is not the shop family, whose smallest unit is 45 square metres');
  assert.deepEqual(family.sizes.map(s => s.areaM2), [250, 500, 750], 'the floor is a neighbourhood shop\'s: 250, 500 and 750 square metres');
  assert.ok(!UNIT_FAMILIES.find(f => f.id === 'shop').for.includes('enterprise_retail'), 'and the shop family no longer claims it');
});

test('rent follows the metres', () => {
  const s = createNewLifeState({ country: 'usa', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  /* v764 - THE HOUSEHOLD SHOP IS BRIEF 0. v757 moves a shop whose brief is not the household one back to its own family's first unit before
     it trades, so brief 1 stands in a 45 square metre kiosk on purpose. This test is about the household-goods floor. */
  companyAction(s, b, 'niche', 0);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  assert.equal(b.premises.areaM2, 250, 'the shop stands in the family\'s smallest unit');
  assert.equal(b.lastPL.units, shopItemsPerMonth(250, 'usa'), 'and sells what that floor carries');
  assert.ok(b.lastPL.rent > 0, 'paying a rent that follows its metres');
});

test('the four countries at a real floor', () => {
  const rows = [];
  for (const c of ['usa', 'gbr', 'deu', 'egy']) {
    const s = createNewLifeState({ country: c, seed: 5 });
    ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
    const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
    companyAction(s, b, 'niche', 0); /* v764 - the household brief, which is the floor this test is about */
    b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
    for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
    companyAction(s, b, 'open');
    for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
    rows.push({ c, profit: b.lastPL.profit, rev: b.lastPL.revenue });
  }
  const egy = rows.find(r => r.c === 'egy');
  assert.ok(egy.profit > 0, 'Egypt\'s shop makes money at a real floor: ' + Math.round(egy.profit));
  const usa = rows.find(r => r.c === 'usa');
  assert.ok(usa.rev > 40000, 'and America\'s takes a real shop\'s money: ' + Math.round(usa.rev));
});
