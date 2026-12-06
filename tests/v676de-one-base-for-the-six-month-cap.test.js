/* v676de - ONE BASE FOR THE SIX-MONTH CAP. The tester saw two tenants on one rule with two bases: Sophie's cap 7,236 (six times her
   renewed 1,206, which is right) and Karim's 379,218 (six times 63,203, a rent recovered from his charge history that no screen
   shows - his villa's rent on Real Estate is 9,250, and six times that is 55,500). The cap is six months of the rent the card prints,
   for every tenancy, so the figure a player can check on the line above the clause is the figure the cap is built from. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const P = await import('../src/systems/propertyLandlord.js');
const V = await import('../src/ui/views.js');
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/* 1. his two tenants, one rule: each cap is six times the rent its own card prints. */
{
  const S = openSave();
  for (const [id, who] of [['prop_84', 'Sophie'], ['prop_1751', 'Karim']]) {
    const prop = S.housing.properties.find(p => p.id === id);
    const t = P.normalizeLandlordState(S, prop).tenant;
    const rent = P.rentNetOfManagement(S, prop).gross;
    const cap = P.arrearsCeilingLocal(S, prop, t);
    assert.ok(rent > 0, who + ' has a rent on the card: ' + rent);
    assert.equal(cap, Math.round(rent * 6), who + "'s cap is six months of the rent on the card: " + cap + ' vs 6 x ' + rent);
  }
}

/* 2. the villa's cap is 55,500, not the recovered 379,218: the number the tester read as a rent nobody can see. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_1751');
  const t = P.normalizeLandlordState(S, prop).tenant;
  const c = P.arrearsCapState(S, prop, t);
  assert.equal(c.cap, 55500, 'six months of the 9,250 the card prints: ' + c.cap);
  assert.equal(c.balance, 446698, 'against the balance he owes');
  assert.equal(c.over, true, 'so the balance is over it and no more rent is added');
  assert.ok(!/379,218|63,203/.test(strip(V.renderRealEstateTabHtml(S, {}))), 'and neither the recovered rent nor the old cap is printed anywhere on the screen');
}

/* 3. the cap moves with the rent the card prints, and a stored balance above it is never restated. */
{
  const S = openSave();
  const prop = S.housing.properties.find(p => p.id === 'prop_1751');
  const t = P.normalizeLandlordState(S, prop).tenant;
  const before = P.tenantArrearsLocal(S, prop, t);
  prop.landlord.lease.rentNative = 12000;
  prop.nativeMonthlyRent = 12000;
  assert.equal(P.arrearsCeilingLocal(S, prop, t), 72000, 'a rent of 12,000 on the card makes the ceiling 72,000');
  assert.equal(P.tenantArrearsLocal(S, prop, t), before, 'and the balance it is measured against does not move');
}
console.log('Passed v676de one base for the six-month cap');
