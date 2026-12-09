import assert from 'node:assert/strict';
import { COUNTRIES } from '../src/data/countries.js';
import { CONSULTATION_ANCHORS, PUBLIC_CONSULTATION_ANCHORS, consultationFeeLocal } from '../src/data/consultationFees.js';
import { DISTRICTS, PROPERTY_MARKET, COMMERCIAL_MARKET, getMarket, commercialFor, districtFor } from '../src/data/propertyMarket.js';
import { SHOP_RENT_PER_M2_V782, TURNOVER_PER_FTE_HEAD_2026 } from '../src/data/ventureCatalog.js';
import { V1_CERTIFICATES, V1_LOAN_PRODUCTS, V1_DIGITAL_WALLETS, V1_GOV_BONDS, V1_INVESTMENT_PRODUCTS, V1_PENSION_PRODUCTS } from '../src/data/megaFinanceAndMarkets.js';
import { ANCHOR_REGISTER, anchorRegisterCounts, anchorEntry } from '../src/data/anchorRegister.js';
import { INTERNSHIPS } from '../src/data/educationExtras.js';
import { TECH_NICHES } from '../src/systems/techStartup.js';
import { SHOP_BASKET_V780 } from '../src/systems/businessPremises.js';

/* Country gaps filled for the existing 18 only: every table covers all 18,
   Egypt rows exact, new rows modelled, register honest. */
const cs = Object.keys(COUNTRIES);
assert.equal(cs.length, 18);
for (const table of [CONSULTATION_ANCHORS, PUBLIC_CONSULTATION_ANCHORS, SHOP_RENT_PER_M2_V782,
  TURNOVER_PER_FTE_HEAD_2026, SHOP_BASKET_V780, V1_CERTIFICATES, V1_LOAN_PRODUCTS,
  V1_DIGITAL_WALLETS, V1_GOV_BONDS, V1_INVESTMENT_PRODUCTS, V1_PENSION_PRODUCTS]) {
  assert.deepEqual(Object.keys(table).sort(), [...cs].sort());
}
for (const c of cs) {
  assert.ok(DISTRICTS[c + '_2026'], `${c} district sheet`);
  assert.ok(PROPERTY_MARKET[c + '_2026'], `${c} property row`);
  assert.ok(COMMERCIAL_MARKET[c + '_2026'], `${c} commercial row`);
}
/* Egypt unchanged. */
assert.equal(consultationFeeLocal('egy', 2026), 500);
assert.equal(SHOP_RENT_PER_M2_V782.egy.monthlyLocal, 1600);
assert.equal(TURNOVER_PER_FTE_HEAD_2026.egy, 267421);
assert.equal(SHOP_BASKET_V780.egy, 400);
/* Switzerland (worst gap) reads its own values, not Egypt/USA defaults. */
/* Swiss private consultation on the wage method: 85,000 / 12 x 1.0 x 0.035 = 248. */
assert.equal(consultationFeeLocal('che', 2026), 248);
assert.ok(getMarket('che', 2026, 'Zurich'));
assert.equal(commercialFor('che', 'Zurich', 'shop').rentPerSqm, 44);
assert.equal(commercialFor('che', 'Zurich', 'shop').basis, 'modelled');
assert.ok(districtFor('che', 2026, 'Zurich'));
assert.ok(V1_CERTIFICATES.che.length && V1_PENSION_PRODUCTS.che.length);
assert.equal(SHOP_RENT_PER_M2_V782.che.kind, 'estimate');
/* Era gates complete. */
assert.ok(INTERNSHIPS.every(i => i.availableFrom));
assert.ok(Object.values(TECH_NICHES).every(n => n.availableFrom));
/* Register: no stale gap rows, modelled fills named, counts add up. */
const counts = anchorRegisterCounts();
assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), ANCHOR_REGISTER.length);
assert.equal(anchorEntry('country-gap:finance-products'), null);
assert.equal(anchorEntry('turnover-per-head:fallback'), null);
assert.equal(anchorEntry('shop-rent-per-m2:che').label, 'modelled');
assert.equal(anchorEntry('shop-rent-per-m2:egy').label, 'sourced');
assert.equal(anchorEntry('country-fill:property-market-estimate').label, 'modelled');
console.log('PASS remodel-country-gaps', ANCHOR_REGISTER.length, counts);
