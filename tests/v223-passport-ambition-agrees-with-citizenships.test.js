import assert from 'node:assert/strict';
/* v223 - THE PASSPORT AMBITION AGREES WITH THE CITIZENSHIPS IT SITS BESIDE. "Your ambition: Establish Legal Residency or Second Passport
   Abroad, Achieved (100%)" printed beside "CITIZENSHIPS HELD: Egypt". ambitionProgress counted merely living abroad as done; the goal's own
   last stage (goalFacts second_passport) wants a second citizenship or permanent residency. Both now ask hasSecondStatusAbroad. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { ambitionStatus } = await import('../src/systems/storyLibrary.js');
const { refreshGoalsProgress } = await import('../src/systems/goalFacts.js');
const { renderPassportVisualHtml } = await import('../src/ui/documents.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const life = () => { const S = createNewLifeState({ seed: 3, country: 'egy', birthYear: 1993, familyTier: 'middle', gender: 'm', ambition: 'global_passport' }); ensureExtendedState(S); return S; };
{ // lives abroad on a visa, one citizenship
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy']; S.legal.residency = { ...S.legal.residency, kind: 'work_visa' };
  refreshGoalsProgress(S);
  const a = ambitionStatus(S);
  assert.equal(a.state, 'in_progress', 'living abroad on a visa is not legal residency or a second passport: ' + a.state + ' ' + a.pct);
  assert.equal(a.pct, 0);
  assert.ok(/CITIZENSHIPS HELD:\s*Egypt/.test(plain(renderPassportVisualHtml(S))));
  assert.notEqual(S.goals.find(g => g.id === 'g_ambition').done, true);
}
{ // a save the old rule stamped done: the stamp the citizenships do not back is cleared
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy'];
  const g = S.goals.find(x => x.id === 'g_ambition'); g.done = true; g.doneYear = 2020; g.doneAge = 27;
  refreshGoalsProgress(S);
  assert.equal(ambitionStatus(S).state, 'in_progress');
  assert.equal(g.done, false); assert.equal(g.doneYear, undefined);
}
{ // a second citizenship reads achieved, and the passport card lists it
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy', 'gbr'];
  refreshGoalsProgress(S);
  assert.equal(ambitionStatus(S).state, 'achieved');
  assert.ok(/CITIZENSHIPS HELD:\s*Egypt, United Kingdom/.test(plain(renderPassportVisualHtml(S))));
}
{ // permanent residency reads achieved
  const S = life(); S.country = 'gbr'; S.legal.residency = { ...S.legal.residency, kind: 'permanent_resident' };
  assert.equal(ambitionStatus(S).state, 'achieved');
}
/* the clearing says so, once */
const notes = (S) => (S.journal || []).map(j => j.text).filter(x => /ambition was recorded as reached/.test(x));
{
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy'];
  const g = S.goals.find(x => x.id === 'g_ambition'); g.done = true; g.doneYear = 2020; g.doneAge = 27;
  refreshGoalsProgress(S); refreshGoalsProgress(S);
  assert.equal(notes(S).length, 1, 'one line, not one per refresh');
  assert.equal(notes(S)[0], 'Your ambition was recorded as reached under a rule that counted living abroad. It now needs permanent residency or a second citizenship, and your only citizenship is Egypt.');
}
{ // a save that genuinely holds a second citizenship gets nothing, and keeps its stamp
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy', 'gbr'];
  const g = S.goals.find(x => x.id === 'g_ambition'); g.done = true; g.doneYear = 2020;
  refreshGoalsProgress(S);
  assert.equal(notes(S).length, 0); assert.equal(g.done, true);
}
{ // no stamp, nothing
  const S = life(); S.country = 'gbr'; S.legal.citizenships = ['egy'];
  refreshGoalsProgress(S); refreshGoalsProgress(S);
  assert.equal(notes(S).length, 0);
}
console.log('Passed v223 passport ambition agrees with citizenships');
