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
  /* The office that writes is the funder from the record, and the line is two sentences: the
     year going on, then what they want. Parent ruling, 10 Dec 2026 (old assertion: the line
     named the whole scholarship, "Sawiris Foundation Scholarship"). */
  assert.match(texts(S).cb_scholarship, /^The Sawiris Foundation office writes a year on\./);
  assert.match(texts(S).cb_scholarship, /\. They mention your grades before you answer, and ask whether you would speak to the next applicants about how you won it\.$/);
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
  assert.equal(texts(S).cb_parent_helped, 'Your father brings it up himself, a year on: you paid for his treatment after the accident, and he has not forgotten it.');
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

/* Child: first birthday only, never a three-year-old. */
{
  const S = base();
  S.relations.childIds = ['kid'];
  S.people.kid = { firstName: 'Karim', alive: true, gender: 'm', birthYear: 2023, birthMonth: 6 };
  assert.equal(texts(S).cb_child_born, undefined, 'age 3: silent');
}

/* Once in a life: a callback already shown never arrives again. */
{
  const S = base();
  S.career.businesses = [{ name: 'Nile Cafe', city: 'Nasr City', foundedYear: 2025, foundedMonth: 5 }];
  assert.ok(texts(S).cb_business_opened);
  S.sceneCounts = { cb_business_opened: 1 };
  assert.equal(texts(S).cb_business_opened, undefined, 'already shown: no second arrival');
}

/* Two different records produce two different lines, not a name swap. */
{
  const mk = (summary) => {
    const S = base();
    S.relations.fatherId = 'dad';
    S.people.dad = { firstName: 'Samir', alive: true, rel: { memories: [
      { kind: 'helped_money', year: 2025, month: 3, summary }] } };
    return texts(S).cb_parent_helped;
  };
  const a = mk('You paid for his treatment after the accident.');
  const b = mk('You covered his rent for three months when work dried up.');
  assert.notEqual(a, b);
  assert.match(a, /treatment after the accident/);
  assert.match(b, /rent for three months/);
}

console.log('deed callbacks ok');
