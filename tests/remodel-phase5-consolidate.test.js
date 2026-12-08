import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getBusinesses, findBusiness, businessKindOf, BUSINESS_VOCABULARY, businessBookCurrency, setBookCurrency, getBookCurrency } from '../src/core/businessRecord.js';
import { getBusinesses as legacyGet, findBusiness as legacyFind } from '../src/systems/businessLegacy.js';
import { getBusinesses as staffGet, findBusiness as staffFind } from '../src/systems/businessStaff.js';
import { businessBookCurrency as moneyTruthBook } from '../src/systems/moneyTruth.js';
import { monthIndex, stateMonthIndex, stateMonthIndexOrZero } from '../src/core/monthIndex.js';
import { businessMonthIndex } from '../src/systems/businessEngine.js';
import { plateFor } from '../src/core/carPlate.js';
import { plateFor as uiPlateFor } from '../src/ui/carDocuments.js';

/* One findBusiness behavior: no id, no business, from every old doorway. */
const cafe = { id: 'biz_1', typeId: 'cafe' };
const company = { id: 'biz_2', typeId: 'enterprise_retail' };
const S = { country: 'egy', year: 2026, month: 3, career: { businesses: [cafe, null, company], business: cafe } };
assert.deepEqual(getBusinesses(S), [cafe, company]);
assert.equal(findBusiness(S, 'biz_2'), company);
assert.equal(findBusiness(S, null), null);
assert.equal(findBusiness(S, 'missing'), null);
assert.equal(legacyFind, findBusiness);
assert.equal(staffFind, findBusiness);
assert.equal(legacyGet, getBusinesses);
assert.equal(staffGet, getBusinesses);
assert.deepEqual(getBusinesses({ career: { business: cafe } }), [cafe]);
assert.deepEqual(getBusinesses(null), []);

/* Vocabulary registry: four words, one kind each. */
assert.equal(businessKindOf(cafe), BUSINESS_VOCABULARY.shop);
assert.equal(businessKindOf(company), BUSINESS_VOCABULARY.company);
assert.equal(businessKindOf({ typeId: 'tech_founder' }), BUSINESS_VOCABULARY.company);
assert.equal(businessKindOf({ typeId: 'supermarket' }), BUSINESS_VOCABULARY.supermarket);

/* One BOOK owner: setting through the owner is what every reader sees. */
assert.equal(businessBookCurrency(S, { figuresCurrency: 'gbr', country: 'egy' }), 'gbr');
assert.equal(businessBookCurrency(S, { country: 'uae' }), 'uae');
assert.equal(businessBookCurrency(S, {}), 'egy');
assert.equal(moneyTruthBook, businessBookCurrency);
setBookCurrency(S, { figuresCurrency: 'gbr', country: 'egy' });
assert.equal(getBookCurrency(), 'gbr');
setBookCurrency(S, cafe);
assert.equal(getBookCurrency(), 'egy');
for (const f of ['src/systems/businessDecisions.js', 'src/systems/businessOperations.js', 'src/ui/businessScreens.js']) {
  assert.ok(!/let BOOK/.test(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), f + ' must not own a BOOK global');
}

/* Month helper: every old variant's defaults preserved. */
assert.equal(monthIndex(2026, 3), 2026 * 12 + 3);
assert.equal(monthIndex(0, 0), 1);
assert.equal(monthIndex(2026, 0, { defaultMonth: 0 }), 2026 * 12);
assert.equal(stateMonthIndex({ year: 2026, month: 3 }), 2026 * 12 + 3);
assert.equal(stateMonthIndex({}), 2026 * 12 + 1);
assert.equal(stateMonthIndexOrZero({}), 1);
assert.equal(businessMonthIndex, stateMonthIndex);

/* Plate issuing moved down, same plate from both doorways. */
assert.equal(plateFor('egy', 'car_1'), uiPlateFor('egy', 'car_1'));
assert.equal(plateFor('gbr', 'car_9'), plateFor('gbr', 'car_9'));

console.log('PASS remodel-phase5-consolidate');
