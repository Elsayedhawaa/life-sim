// v2.24: country-level narrative rewrite keeps people whose first name is
// also a city; places still rewrite (0789f84's feature is unchanged).
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { countryLevelNarrative } = await import('../src/ui/views.js');
const { createNewLifeState } = await import('../src/core/schema.js');

const S = createNewLifeState({ country: 'usa', seed: 12 });

// The feature: cities present at country level.
assert.equal(countryLevelNarrative('A day in Chicago', S), 'A day in United States');
assert.equal(countryLevelNarrative('Born in New York, United States in 1998 into a middle-class family', S), 'Born in United States in 1998 into a middle-class family');

// The bug: a father named Austin showed as 'United States (accountant)'.
const birth = 'Born in New York, United States in 1998 into a middle-class family — Austin (accountant) and Lauren (school teacher), with your older brother Adam.';
const out = countryLevelNarrative(birth, S);
assert.ok(out.includes('Austin (accountant)'), 'father keeps his name: ' + out);
assert.ok(out.includes('Lauren (school teacher)'), out);
assert.ok(!out.includes('United States (accountant)'), out);
assert.ok(out.includes('Born in United States in 1998'), 'the place still rewrites: ' + out);

// Institution guard still holds.
assert.equal(countryLevelNarrative('He studies at Cairo University now', S), 'He studies at Cairo University now');

console.log('PASS v224-city-person-names');

// Kinship lines: 'Your father Austin found a new job' keeps the name too.
assert.equal(countryLevelNarrative('Your father Austin found a new job as an accountant in New York.', S), 'Your father Austin found a new job as an accountant in United States.');
assert.equal(countryLevelNarrative('Your grandmother came to stay for a week.', S), 'Your grandmother came to stay for a week.');
console.log('PASS v224-city-person-names kinship');

// Proper fix: any sentence shape keeps a known person's city-name.
S.people.test_austin = { firstName: 'Austin' };
assert.equal(countryLevelNarrative('You met Austin at work and clicked.', S), 'You met Austin at work and clicked.');
assert.equal(countryLevelNarrative('Austin called about the weekend.', S), 'Austin called about the weekend.');
delete S.people.test_austin;
// A place that shares nobody's name still rewrites (Dallas is not in the
// US city list; Houston is, and nobody here is named Houston).
assert.equal(countryLevelNarrative('A day in Houston', S), 'A day in United States');
console.log('PASS v224-city-person-names proper');
