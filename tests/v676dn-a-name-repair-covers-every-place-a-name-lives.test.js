/* v676dn: A NAME IS A NAME, WHEREVER THE GAME COMPOSED IT. The separator repair covered businesses and properties. People, cars,
   lands and inventory items keep their own name fields and nothing repaired them: a half-fix that looks done until a composed name
   lands in one of those four places. Same rule, same comma, one function for the four, and it runs on load beside the other two.
   Fixture: his May 1998 save with a dash put back into one name of each kind. */
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(String(k)) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { openSave } = await import('./fixtures/v676o-his-save.mjs');
const C = await import('../src/core/schema.js');

const S = openSave();
const person = Object.values(S.people)[0];
person.fullName = 'Mona Hawaa — Selim';
S.cars = S.cars || [];
if (!S.cars.length) S.cars.push({ id: 'car_t', name: 'x' });
S.cars[0].name = 'Toyota Corolla — 1996';
S.housing.lands = S.housing.lands || [];
if (!S.housing.lands.length) S.housing.lands.push({ id: 'land_t', name: 'x' });
S.housing.lands[0].name = 'Ain Sokhna Plot — Phase 2';
S.inventory = S.inventory || [];
if (!S.inventory.length) S.inventory.push({ id: 'inv_t', name: 'x' });
S.inventory[0].name = 'Gold Chain — 21k';
const car = S.cars[0];
S.journal.unshift({ id: 'j_name', turn: 1, year: S.year, month: S.month, age: 27, category: 'life', text: 'Mona Hawaa — Selim called.' });

const changed = C.normaliseOtherNameSeparators(S);
assert.equal(changed, 4, 'the repair names the four it changed');
assert.equal(person.fullName, 'Mona Hawaa, Selim', 'a person takes the comma: ' + person.fullName);
assert.equal(car.name, 'Toyota Corolla, 1996', 'a car takes it: ' + car.name);
assert.equal(S.housing.lands[0].name, 'Ain Sokhna Plot, Phase 2', 'a plot takes it: ' + S.housing.lands[0].name);
assert.equal(S.inventory[0].name, 'Gold Chain, 21k', 'an item takes it: ' + S.inventory[0].name);
assert.equal(S.journal[0].text, 'Mona Hawaa, Selim called.', 'and the diary line quoting her moves with her: ' + S.journal[0].text);
assert.equal(C.normaliseOtherNameSeparators(S), 0, 'a second pass changes nothing');

/* the load runs all three repairs, so a save that arrives with dashes in every kind of name leaves clean */
const S2 = openSave();
Object.values(S2.people)[0].fullName = 'A — B';
S2.cars = S2.cars || []; if (!S2.cars.length) S2.cars.push({ id: 'car_t2', name: 'x' });
S2.housing.lands = S2.housing.lands || []; if (!S2.housing.lands.length) S2.housing.lands.push({ id: 'land_t2', name: 'x' });
S2.inventory = S2.inventory || []; if (!S2.inventory.length) S2.inventory.push({ id: 'inv_t2', name: 'x' });
S2.cars[0].name = 'C — D';
S2.housing.lands[0].name = 'E — F';
S2.inventory[0].name = 'G — H';
S2.housing.properties[0].name = 'I — J';
C.ensureExtendedState(S2);
assert.equal(Object.values(S2.people)[0].fullName, 'A, B', 'the load repairs a person');
assert.equal(S2.cars[0].name, 'C, D', 'the load repairs a car');
assert.equal(S2.housing.lands[0].name, 'E, F', 'the load repairs a plot');
assert.equal(S2.inventory[0].name, 'G, H', 'the load repairs an item');
assert.equal(S2.housing.properties[0].name, 'I, J', 'and the property repair still runs beside them');
console.log('PASS v676dn-a-name-repair-covers-every-place-a-name-lives');
