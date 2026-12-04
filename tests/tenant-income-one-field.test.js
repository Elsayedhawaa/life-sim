// A tenant's pay is one number: the board's pay for the job, held on the person. The tenant record's two copies are
// derived from it on load, so a sitting tenant can no longer carry the wage of the year he moved in.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const pi = await import('../src/systems/personIncome.js');
const ui = await import('../src/ui/propertyLandlord.js');
const { convertCurrency } = await import('../src/data/economy.js');

const S = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1970 }); ensureExtendedState(S);
S.year = 1998; S.month = 5; S.player.age = 28;
const person = (id, pay, country) => ({ id, firstName: id, fullName: id, alive: true, age: 40, role: 'tenant',
  nationality: country, residenceCountry: country, country,
  career: { title: 'Nurse', employer: 'Clinic', wageModel: 1, monthlyIncomeLocal: pay }, rel: {}, traits: {} });
S.people = {
  karim: person('karim', 406, 'egy'),
  luke: person('luke', 1461, 'gbr')
};
const egyProp = { id: 'v1', name: 'Villa', country: 'egy', landlord: { tenant: { personId: 'karim', name: 'Karim', jobTitle: 'Nurse', employer: 'Clinic', monthlyIncomeLocal: 112069, monthlyIncomeNative: 406 } } };
const gbrProp = { id: 't1', name: 'Terrace', country: 'gbr', landlord: { tenant: { personId: 'luke', name: 'Luke', jobTitle: 'Chef', employer: 'X', monthlyIncomeLocal: 43563, monthlyIncomeNative: 1461 } } };
S.housing.properties = [egyProp, gbrProp];
S.journal = [];

pi.reconcilePersonIncomes(S);

assert.equal(egyProp.landlord.tenant.monthlyIncomeLocal, 406, 'the same-currency copy follows the person, 112,069 is gone');
assert.equal(egyProp.landlord.tenant.monthlyIncomeNative, 406);
const lukeLocal = Math.round(convertCurrency(1461, 'gbr', 'egy', 1998));
assert.equal(gbrProp.landlord.tenant.monthlyIncomeLocal, lukeLocal, 'the player-currency copy is the person\'s pay converted, not the year he moved in');
assert.equal(gbrProp.landlord.tenant.monthlyIncomeNative, 1461);

/* Idempotent, and it moves no money: nothing is journalled, no person's pay changes. */
const before = JSON.stringify({ a: egyProp.landlord.tenant, b: gbrProp.landlord.tenant, k: S.people.karim.career, l: S.people.luke.career });
pi.reconcilePersonIncomes(S);
assert.equal(JSON.stringify({ a: egyProp.landlord.tenant, b: gbrProp.landlord.tenant, k: S.people.karim.career, l: S.people.luke.career }), before, 'a second load changes nothing');
assert.equal(S.journal.length, 0, 'no journal line: the copy moves no money');
assert.equal(S.people.karim.career.monthlyIncomeLocal, 406, 'the person\'s pay is untouched');

/* The card prints the person's pay, and with no person record it prints the native copy, never the stale local one. */
const card = ui.tenantPayText(S, egyProp, S.people.karim, egyProp.landlord.tenant);
assert.ok(!card.includes('112'), `the card does not print the stale copy: ${card}`);
assert.ok(card.includes('406'), card);
const gbrCard = ui.tenantPayText(S, gbrProp, S.people.luke, gbrProp.landlord.tenant);
assert.ok(gbrCard.includes('1,461'), gbrCard);
const orphan = { personId: 'gone', name: 'Gone', jobTitle: 'Nurse', monthlyIncomeLocal: 112069, monthlyIncomeNative: 406 };
const orphanCard = ui.tenantPayText(S, egyProp, undefined, orphan);
assert.ok(!orphanCard.includes('112'), `a tenant with no person record prints the native copy: ${orphanCard}`);
assert.ok(orphanCard.includes('406'), orphanCard);
console.log('tenant income one field: ok');
