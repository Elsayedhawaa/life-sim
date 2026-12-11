// Muse's agenda item 4: the two people the player sees most get a voice of their own. The spouse
// asks for something read off the record - the week his job keeps, the age of his youngest child,
// the affection on the marriage - and the boss notices what the review already measures. One
// household ask a year, and nothing fires when the record has nothing to say.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { spouseWant, bossNotice, spouseOf, tickHouseholdInitiative } = await import('../src/systems/householdInitiative.js');

const life = () => {
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 200000;
  S.people = S.people || {};
  S.people['sp1'] = { id: 'sp1', firstName: 'Nadia', fullName: 'Nadia Fahmy', alive: true, age: 38, rel: { affection: 70, trust: 60, resentment: 0 } };
  S.people['kid1'] = { id: 'kid1', firstName: 'Omar', fullName: 'Omar', alive: true, age: 2 };
  S.relations.spouseIds = ['sp1'];
  S.relations.childIds = ['kid1'];
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 40, startYear: 2020, monthsInRole: 12, monthsAtFirm: 60, performance: 68, workMode: 'normal' };
  return S;
};

/* 1. a long week at work is what the spouse asks about, before anything else */
{
  const S = life();
  S.career.job.workMode = 'overtime';
  const w = spouseWant(S);
  assert.ok(w && w.want === 'your time', 'the ask is for his time: ' + JSON.stringify(w));
  assert.match(w.text, /evening/i, 'and it names what it wants: ' + w.text);
  assert.match(w.text, /Nadia/, 'and it is the spouse on the record who asks');
}

/* 2. with a normal week, a child under five is what she asks about */
{
  const S = life();
  const w = spouseWant(S);
  assert.equal(w.want, 'a hand at home', 'a two-year-old in the house comes first after the hours: ' + JSON.stringify(w));
  assert.match(w.text, /Omar/, 'and the child is named from the record');
}

/* 3. no young child, low affection: she wants to talk about the two of them */
{
  const S = life();
  S.people.kid1.age = 9;
  S.people.sp1.rel.affection = 30;
  assert.equal(spouseWant(S).want, 'to talk about the two of you');
}

/* 4. nothing pressing: a weekend away, not silence */
{
  const S = life();
  S.people.kid1.age = 9;
  assert.equal(spouseWant(S).want, 'a weekend away');
}

/* 5. no spouse on the record, no ask */
{
  const S = life();
  S.relations.spouseIds = [];
  assert.equal(spouseOf(S), null, 'no spouse');
  assert.equal(spouseWant(S), null, 'and no ask invented for one');
}

/* 6. the boss notices what the review measures: good reviews and two years in, or a dip, or the hours */
{
  const S = life();
  S.career.job.performance = 82; S.career.job.monthsAtFirm = 30;
  assert.equal(bossNotice(S).want, 'a word about your future');
  S.career.job.performance = 38; S.career.job.monthsAtFirm = 30;
  assert.equal(bossNotice(S).want, 'an explanation');
  assert.match(bossNotice(S).text, /38/, 'the figure the review reads is the figure the scene names');
  S.career.job.performance = 60; S.career.job.monthsAtFirm = 14; S.career.job.workMode = 'overtime';
  assert.equal(bossNotice(S).want, 'the hours');
  S.career.job.workMode = 'normal'; S.career.job.monthsAtFirm = 6;
  assert.equal(bossNotice(S), null, 'a quiet record is not a scene');
}

/* 7. one household ask a year, spouse first, and it moves a field the game already keeps */
{
  const S = life();
  const queued = tickHouseholdInitiative(S);
  assert.ok(queued && queued.kind === 'spouse', 'the spouse asks first: ' + JSON.stringify(queued));
  assert.equal(S.lastHouseholdSceneYear, S.year, 'and the year is stamped');
  const again = tickHouseholdInitiative(S);
  assert.equal(again, null, 'no second household scene in the same year');
  /* the first scene of a year goes straight in as the active one, so read both places */
  const scene = (S.activeScene && String(S.activeScene.key || '').startsWith('household_spouse_') ? S.activeScene : null)
    || (S.sceneQueue || []).find(x => String(x.key || '').startsWith('household_spouse_'))
    || (S.sceneQueue || [])[0];
  assert.ok(scene && scene.choices && scene.choices.length === 2, 'the scene offers taking the time or not');
  const affectionBefore = S.people.sp1.rel.affection;
  scene.choices[0].effect(S);
  assert.ok(S.people.sp1.rel.affection > affectionBefore, 'taking the time moves the affection the marriage already tracks');
  assert.ok((S.journal || []).some(e => /made the time Nadia asked for/.test(e.text || '')), 'and it is journalled in plain words');
}

/* 8. a man with no spouse and no job gets no household scene at all */
{
  const S = life();
  S.relations.spouseIds = [];
  S.career.job = null;
  assert.equal(tickHouseholdInitiative(S), null, 'nothing to ask and nobody to notice');
}
console.log('household-initiative ok');
