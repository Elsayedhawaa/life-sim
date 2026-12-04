// v223: First Child and Married take the date of the event the record holds, and a past or unknown event writes no journal line in the
// year it was first noticed (so the year recap does not list a child born in 1990 as a 1998 milestone).
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { evaluateProgress, getProgress } = await import('../src/systems/progressEngine.js');
const { renderYearReviewHtml } = await import('../src/ui/views.js');
const mk = () => { const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' }); ensureExtendedState(S); S.year = 1998; S.month = 5; S.player.age = 28; return S; };
const entries = (S, re) => S.journal.filter(j => re.test(j.text));
{ /* a child born in 1990, a marriage with no couple record */
  const S = mk();
  const ch = createPerson(S, { role: 'child', age: 8, nationality: 'egy', residenceCountry: 'egy' }); ch.birthYear = 1990; ch.birthMonth = 3;
  S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  evaluateProgress(S);
  const a = S.progress.achievements.find(x => x.id === 'first_child');
  assert.deepEqual([a.year, a.month], [1990, 3], 'dated from the child\'s birth');
  assert.equal(entries(S, /First Child/).length, 0, 'no journal line for a past event');
  assert.ok(!/Had your first child|First Child/.test(renderYearReviewHtml(S, 1998).replace(/<[^>]+>/g, ' ')), 'the 1998 recap does not list it');
  assert.ok(getProgress(S).earned.some(e => e.id === 'first_child'), 'it still counts as earned');
}
{ /* married with a dated couple record: 1993 */
  const S = mk();
  S.marriage = { couples: [{ id: 'c1', stage: 'married', partners: ['player', 'p_x'], stageHistory: [{ stage: 'married', year: 1993, month: 6 }] }] };
  evaluateProgress(S);
  const a = S.progress.achievements.find(x => x.id === 'married');
  assert.deepEqual([a.year, a.month], [1993, 6], 'dated from the couple record');
  assert.equal(entries(S, /Milestone, Married/).length, 0, 'no journal line for a past marriage');
}
{ /* married, no date anywhere: earned undated, nothing stamped with today */
  const S = mk();
  S.marriage = { couples: [{ id: 'c1', stage: 'married', partners: ['player', 'p_x'] }] };
  evaluateProgress(S);
  const a = S.progress.achievements.find(x => x.id === 'married');
  assert.ok(a && a.year === null && a.month === null, 'undated, not 1998');
  assert.equal(entries(S, /Milestone, Married/).length, 0, 'no journal line without a date');
}
{ /* a child born this very month still journals */
  const S = mk();
  const ch = createPerson(S, { role: 'child', age: 0, nationality: 'egy', residenceCountry: 'egy' }); ch.birthYear = 1998; ch.birthMonth = 5;
  S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  evaluateProgress(S);
  assert.equal(entries(S, /Milestone, First Child/).length, 1, 'a birth today is journaled today');
}
{ /* other achievements still date when noticed */
  const S = mk(); S.cars = [{ id: 'c' }];
  evaluateProgress(S);
  const a = S.progress.achievements.find(x => x.id === 'first_car');
  assert.deepEqual([a.year, a.month], [1998, 5], 'non-family milestones keep the noticed date');
}
console.log('v223 family milestone dated by the event - OK');
