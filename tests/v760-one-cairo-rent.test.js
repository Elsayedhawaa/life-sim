/* v760 - ONE CAIRO RENT, AND THE OLD INDEXED LEASES RE-PRICED IN THE OPEN.

   The district rent index priced a district by its own population against the city's median population. That is not a rent: it made
   Downtown Cairo 0.08 of the city rate and Ameriya 5.62, so the cheapest square metre in Cairo was its most central district and a
   working district cost 7,223 EGP a square metre. Two published routes put a Cairo shop at 1,100 to 1,300 EGP a square metre a month
   and neither gives a per-district split, so every Egyptian shop pays the city rate and the district decides what a shop can SELL.

   This asserts the withdrawal, and the migration that re-prices a lease signed against the index - visibly, in the journal, once. */
import assert from 'node:assert/strict';
import test from 'node:test';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { companyAction } = await import('../src/systems/companyLifecycle.js');
const { rentBusinessPremises, listCommercialPremises, districtRentIndex, migrateEgyptDistrictRentV760 } = await import('../src/systems/businessPremises.js');

function shopIn(district) {
  const s = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(s); s.player.age = 40; s.year = 2026; s.month = 1; s.money.cash = 1e9;
  const b = createBusiness(s, 'enterprise_retail', 'C', { mode: 'full_time' }).biz;
  companyAction(s, b, 'niche', 0);
  const units = listCommercialPremises(s, s.city, 'egy', 'egy', { typeId: b.typeId, country: 'egy', enterprise: { niche: 0 } }, district)
    .filter(u => u.kind === 'rented' && u.family === 'household_shop');
  return { s, b, unit: units[0], units };
}

test('the withdrawn index is one everywhere', () => {
  for (const d of ['Downtown Cairo', 'Ameriya', 'Nasr City', 'Maadi', null]) {
    assert.equal(districtRentIndex('Cairo', 'egy', d), 1, `${d || 'no district'} is priced at the city rate`);
  }
});

test('two districts, one rent: the same floor costs the same anywhere in Cairo', () => {
  const a = shopIn('Downtown Cairo');
  const b = shopIn('Ameriya');
  assert.equal(a.unit.monthlyRentLocal, b.unit.monthlyRentLocal, 'the same unit costs the same in both districts');
  assert.equal(a.unit.rentIndex, 1, 'and the unit says it is the city rate');
  assert.equal(a.unit.rentPerSqm, b.unit.rentPerSqm, 'the per-square-metre rate does not move by district');
});

test('a lease signed against the withdrawn index is re-priced once, and says so', () => {
  const { s, b, unit } = shopIn('Ameriya');
  const perSqm = unit.rentPerSqm;
  const area = unit.areaM2;
  /* a lease as the withdrawn index priced it: Ameriya at 5.62 times the city rate */
  b.premises = { kind: 'rented', unitId: unit.unitId, label: unit.label, areaM2: area, city: 'Cairo', country: 'egy', monthlyRentLocal: Math.round(perSqm * area * 5.62), rentIndex: 5.62, conditionPct: 90 };
  const before = b.premises.monthlyRentLocal;
  const journalsBefore = (s.journal || []).length;
  const moved = migrateEgyptDistrictRentV760(s);
  assert.equal(moved, 1, 'one lease moved');
  assert.equal(b.premises.monthlyRentLocal, Math.round(perSqm * area), 'to the city rate');
  assert.equal(b.premises.rentIndex, 1, 'and the index is gone');
  const added = (s.journal || []).slice(0, (s.journal || []).length - journalsBefore);
  assert.equal(added.length, 1, 'one journal line, not a silent change');
  assert.match(String(added[0].text || ''), /re-priced/, 'the line says the rent moved');
  assert.ok(String(added[0].text || '').includes(String(before)) || /from/.test(String(added[0].text || '')), 'and carries the old rent');
  assert.equal(migrateEgyptDistrictRentV760(s), 0, 'running again moves nothing');
});

test('a lease already at the city rate is left alone and writes nothing', () => {
  const { s, b, unit } = shopIn('Nasr City');
  b.premises = { kind: 'rented', unitId: unit.unitId, label: unit.label, areaM2: unit.areaM2, city: 'Cairo', country: 'egy', monthlyRentLocal: unit.monthlyRentLocal, rentIndex: 1, conditionPct: 90 };
  const journalsBefore = (s.journal || []).length;
  assert.equal(migrateEgyptDistrictRentV760(s), 0, 'nothing moved');
  assert.equal((s.journal || []).length, journalsBefore, 'and nothing was written');
});
