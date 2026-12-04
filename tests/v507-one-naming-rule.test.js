import assert from 'node:assert/strict';
import { businessLineLabel } from '../src/core/schema.js';
import * as screens from '../src/ui/businessScreens.js';
/* v507 - ONE NAMING RULE. A company prints its own name; a branch prints "<parent> - <city>". Labelled fixtures. */
assert.equal(typeof screens.renderBusinessesScreen, 'function', 'businessScreens loads with businessLineLabel imported');
assert.equal(businessLineLabel({ name: 'Hawaa Specialty' }), 'Hawaa Specialty');
for (const [name, city] of [['Hawaa Specialty - Second shop Manchester', 'Manchester'], ['Hawaa Specialty, Second shop Edinburgh', 'Edinburgh'], ['Hawaa Specialty, Second shop Alexandria', 'Alexandria']]) {
  assert.equal(businessLineLabel({ name, city, isBranch: true }), 'Hawaa Specialty - ' + city, name);
}
assert.equal(businessLineLabel({ name: 'Odd Name', isBranch: true, city: 'Leeds' }), 'Odd Name', 'a name that does not match the branch pattern is left alone');
console.log('v507 ok');
