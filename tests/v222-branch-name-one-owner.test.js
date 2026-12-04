// A branch name is one name: a card's title and its body print it the same, and an older dash spelling is stored in the comma form.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { countryLevelNarrative } = await import('../src/ui/views.js');
const { createNewLifeState, ensureExtendedState, branchNameCommaForm } = await import('../src/core/schema.js');
const { migrateBusinesses } = await import('../src/systems/businessEngine.js');
const S = createNewLifeState({ seed: 1, country: 'gbr', birthYear: 1990 }); ensureExtendedState(S);
const name = 'Corner Bakery, Second shop Edinburgh';
S.career.businesses = [{ id: 'b1', name, isBranch: true, typeId: 'cafe', city: 'Edinburgh', country: 'gbr' }];
const title = name;
const body = `A supplier is late at ${name}. You also pass through Edinburgh.`;
const out = countryLevelNarrative(body, S);
assert.ok(out.includes(`late at ${title}.`), out);
assert.ok(!/Second shop United Kingdom/.test(out), out);
assert.match(out, /pass through United Kingdom\./, 'a real place is still rewritten');
/* the journal, the turn result and the scene all read this one function */
assert.equal(countryLevelNarrative(`Rent paid for ${name}.`, S), `Rent paid for ${name}.`);
/* an older build's dash spelling is normalised on load */
for (const old of ['Corner Bakery \u2014 Second shop Edinburgh', 'Corner Bakery \u2013 Second shop Edinburgh', 'Corner Bakery - Second shop Edinburgh'])
  assert.equal(branchNameCommaForm(old), name, old);
assert.equal(branchNameCommaForm('Sun - Shop Cairo Ltd'), 'Sun, Shop Cairo Ltd');
assert.equal(branchNameCommaForm(name), name);
S.career.businesses[0].name = 'Corner Bakery \u2014 Second shop Edinburgh';
migrateBusinesses(S);
assert.equal(S.career.businesses[0].name, name);
assert.equal(S.businessRepairPending, true, 'the repaired name is written back');
console.log('branch name one owner OK');
