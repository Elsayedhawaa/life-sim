// v676bl (play tester, May 1998 save): Freya Wright carried the same reach-out twice - "You reached out after about 2 years apart.
// The friendship is alive again. (1998)" and "You reached out after about 2 years apart — the friendship is alive again. (1994)".
// v676az stopped a second copy being written (the comparison ignores case and punctuation), but it could not remove a pair the save
// already held, and nothing collapsed it. This is the one-time load migration: versioned, journalled, written back with the save, and
// never a write-on-read.
import assert from 'node:assert/strict';
import { openSave, closeScene, savedText, SAVE_KEY } from './fixtures/v676o-his-save.mjs';
const views = await import('../src/ui/views.js');
const { migrateOneReachOutMemory } = await import('../src/systems/socialEnergy.js');
const reachOuts = (p) => (p.rel.memories || []).filter(m => /reached out/i.test(m.summary || ''));

/* his save: the pair becomes one, and the one that happened is the one kept */
{
  const S = openSave(); closeScene(S);
  const f = S.people.p_65;
  const got = reachOuts(f);
  assert.equal(got.length, 1, 'Freya carries one reach-out memory: ' + got.map(m => m.year).join(', '));
  assert.equal(got[0].year, 1994, 'the first one is kept, which is the rule markReconnected now writes by');
  assert.match(got[0].summary, /apart — the friendship is alive again/, 'with its own words, not rewritten');
  /* the other people who reached out once are untouched */
  for (const id of ['p_12', 'p_13', 'p_35', 'p_478']) {
    assert.equal(reachOuts(S.people[id]).length, 1, `person ${id} keeps the one memory he had`);
  }
  /* journalled once, naming the person and the year the record keeps */
  const said = S.journal.filter(j => /Repeated copies of one memory were merged/.test(j.text || ''));
  assert.equal(said.length, 1, 'the merge is said once');
  assert.match(said[0].text, /Freya Wright \(1994\)/, 'and names the person and the year kept: ' + said[0].text);
  assert.match(said[0].text, /A reach-out is kept as one memory/, 'and says the rule, not that the later calls never happened');
  assert.equal(S.migrations.v676blReachOutMemory, true, 'the migration is marked on the save');
}

/* it is written back with the save, and a second load neither merges nor journals again */
{
  openSave(); /* loads his save and writes the repaired one back */
  const stored = JSON.parse(localStorage.getItem(SAVE_KEY));
  assert.equal(reachOuts(stored.people.p_65).length, 1, 'the stored save holds one copy');
  assert.equal(stored.migrations.v676blReachOutMemory, true, 'and carries the migration marker');
  const again = openSave(JSON.stringify(stored)); closeScene(again);
  assert.equal(reachOuts(again.people.p_65).length, 1, 'still one copy');
  assert.equal(again.journal.filter(j => /Repeated copies of one memory were merged/.test(j.text || '')).length, 1, 'and no second journal line');
}

/* a reach-out with a different span is a different act, and stays */
{
  const S = openSave(); closeScene(S);
  S.migrations.v676blReachOutMemory = false;
  S.people.p_65.rel.memories.unshift(
    { id: 'mem_x', year: 1998, month: 3, turn: 1, kind: 'visited', summary: 'You reached out after about 2 years apart. The friendship is alive again.' },
    { id: 'mem_y', year: 1992, month: 3, turn: 1, kind: 'visited', summary: 'You reached out after about 6 years apart. The friendship is alive again.' }
  );
  assert.equal(migrateOneReachOutMemory(S), 1, 'only the same-span copy is merged');
  const years = reachOuts(S.people.p_65).map(m => m.year).sort();
  assert.deepEqual(years, [1992, 1994], 'the 6-year silence and the first 2-year one both stay: ' + years);
}

/* never write-on-read: rendering the People card does not merge or mark anything */
{
  const S = openSave(); closeScene(S);
  S.migrations.v676blReachOutMemory = false;
  S.people.p_65.rel.memories.unshift({ id: 'mem_z', year: 1998, month: 1, turn: 1, kind: 'visited', summary: 'You reached out after about 2 years apart. The friendship is alive again.' });
  const before = reachOuts(S.people.p_65).length;
  views.renderPeopleTabHtml(S, {});
  assert.equal(reachOuts(S.people.p_65).length, before, 'the renderer leaves the record alone');
  assert.equal(S.migrations.v676blReachOutMemory, false, 'and the migration is still waiting for the next load');
}

/* the raw save really does hold the copies this migration is for: 1998 and 1996 in the current wording, 1994 in the older one.
   v700's repair already collapses two memories with the identical sentence, which is why the card showed 1998 and 1994; the 1994
   copy differs by punctuation, so nothing before this migration touched it. */
{
  const raw = JSON.parse(savedText);
  const got = reachOuts(raw.people.p_65);
  assert.equal(got.length, 3, 'fixture: the stored save carries three reach-out lines');
  assert.equal(got[0].summary, got[1].summary, 'two of them are the identical sentence (v700\'s repair collapses those)');
  assert.notEqual(got[1].summary, got[2].summary, 'and the third differs only in punctuation');
}
console.log('v676bl: the reach-out pair in the save is merged once, journalled, and written back');
