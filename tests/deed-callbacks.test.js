import assert from 'node:assert';
import { buildDeedCallbacks } from '../src/systems/deedCallbacks.js';

const base = () => ({
  year: 2026, month: 6, sceneCounts: {},
  education: { scholarships: [] }, career: { businesses: [] },
  relations: { childIds: [] }, people: {}, housing: { properties: [] },
});
const texts = (S) => Object.fromEntries(buildDeedCallbacks(S).map(([k, b]) => [k, b().text]));

/* Empty record: silence, no generic lines. */
assert.deepEqual(buildDeedCallbacks(base()), [], 'empty fields fire nothing');

/* Scholarship: named, a year on; not before; not twice with the office card. */
{
  const S = base();
  S.education.scholarships = [{ id: 'sawiris', status: 'awarded', year: 2025 }];
  assert.match(texts(S).cb_scholarship, /Sawiris Foundation Scholarship/);
  S.education.scholarships[0].year = 2026;
  assert.equal(texts(S).cb_scholarship, undefined, 'under a year: silent');
  S.education.scholarships[0].year = 2025;
  S.sceneCounts = { ev_back_uni_scholarship_later: 1 };
  assert.equal(texts(S).cb_scholarship, undefined, 'office card already fired: no second callback');
}

/* Business: name and city from the record, a year on. */
{
  const S = base();
  S.career.businesses = [{ name: 'Nile Cafe', city: 'Nasr City', foundedYear: 2025, foundedMonth: 5 }];
  assert.match(texts(S).cb_business_opened, /Nile Cafe in Nasr City has been open a year/);
  S.career.businesses[0].foundedYear = 2026;
  assert.equal(texts(S).cb_business_opened, undefined);
}

/* Parent helped: quotes the recorded memory summary. */
{
  const S = base();
  S.relations.fatherId = 'dad';
  S.people.dad = { firstName: 'Samir', alive: true, rel: { memories: [
    { kind: 'helped_money', year: 2025, month: 3, summary: 'You paid for his treatment after the accident.' }] } };
  assert.match(texts(S).cb_parent_helped, /You paid for his treatment after the accident\./);
}

/* Child: son reads as a son, daughter as a daughter, from the child's record. */
for (const [gender, noun] of [['m', 'son'], ['f', 'daughter']]) {
  const S = base();
  S.relations.childIds = ['kid'];
  S.people.kid = { firstName: 'Karim', alive: true, gender, birthYear: 2025, birthMonth: 6 };
  assert.match(texts(S).cb_child_born, new RegExp(`Your ${noun} Karim is 1 this month`));
}

/* Home: exact line, only with a stored taken date a year old. */
{
  const S = base();
  S.housing.properties = [{ name: 'Flat' }];
  assert.equal(texts(S).cb_home_taken, undefined, 'no date stored: silent');
  S.housing.properties = [{ name: 'Flat', boughtYear: 2024, boughtMonth: 1 }];
  assert.equal(texts(S).cb_home_taken,
    "The building's management writes about the roof, and asks when the block was built.");
}

console.log('deed callbacks ok');
