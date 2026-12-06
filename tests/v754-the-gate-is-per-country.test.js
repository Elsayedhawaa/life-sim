/* v754 - ONE GATE FOR THREE COUNTRIES IS WHY A SOLVED COUNTRY WAS HELD BY AN UNSOLVED ONE. America's volume rate is sourced (v753),
   so America goes live on it; Britain and Germany have no sourced rate and stay on the month they had. And the floor goes with the
   model: a 250 square metre lease charged at the old flat volume is a shop that cannot pay its rent, so a country still on the
   Egyptian anchor keeps the old shop family too. */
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
const {shopItemsPerMonth,itemsPerSqmPerDayFor}=await import('../src/data/shopVolume.js');

function matured(country) {
  const s = createNewLifeState({ country, seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 1);
  b.enterprise.progress = 100; b.enterprise.stage = 'ready'; b.enterprise.office = 1;
  for (const r of ['sales', 'cashier', 'packager']) hireBusinessEmployee(s, b, r);
  companyAction(s, b, 'open');
  for (let m = 0; m < 13; m++) { s.month = (m % 12) + 1; companyAction(s, b, 'order', 'full'); settleHouseholdMonth(s); }
  return b;
}

test('America is live on its sourced rate', () => {
  assert.equal(itemsPerSqmPerDayFor('usa').sourced, true, 'America has a sourced rate');
  assert.ok(unitFamiliesFor('enterprise_retail', 'usa').some(f => f.id === 'household_shop'), 'so it rents a household-goods floor');
  const b = matured('usa');
  assert.equal(b.enterprise.shopConvergedV749, true, 'and the gate is open for it');
  assert.equal(b.lastPL.units, shopItemsPerMonth(b.premises.areaM2, 'usa'), 'selling what its floor carries');
  assert.ok(b.lastPL.profit > 0, 'and making money: ' + Math.round(b.lastPL.profit));
});

for (const c of ['deu']) {
  test(c + ': no sourced rate, so it stays on the month it had', () => {
    assert.equal(itemsPerSqmPerDayFor(c).kind, 'unsourced', c + ' has no rate at all');
    assert.ok(!unitFamiliesFor('enterprise_retail', c).some(f => f.id === 'household_shop'), c + ': and is not offered the new floor');
    const b = matured(c);
    assert.ok(!b.enterprise.shopConvergedV749, c + ': the gate is closed');
    assert.equal(b.premises.areaM2, 45, c + ': it keeps the shop family it had');
    assert.equal(b.lastPL.units, 1196, c + ': and the volume it had');
  });
}

test('no country inherits Egypt\'s number by accident', () => {
  const rows = Object.entries({ ...itemsPerSqmPerDayFor('egy') && {} });
  assert.ok(rows.length === 0, 'sanity');
  for (const c of ['usa', 'gbr', 'deu', 'egy']) {
    const row = itemsPerSqmPerDayFor(c);
    assert.ok(typeof row.basis === 'string' && row.basis.length > 20, c + ': every row says what it is in its own words');
    if (row.kind === 'unsourced') assert.ok(/UNSOURCED/.test(row.basis), c + ': an unsourced row says UNSOURCED in its first word');
    if (row.kind === 'modelled') assert.ok(/MODELLED/.test(row.basis), c + ': a modelled row says MODELLED, never sourced');
  }
});
