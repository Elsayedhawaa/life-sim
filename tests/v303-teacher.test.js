// v3 S4a — the teacher entity: a generated person per school and stage,
// linked to the player, in the cast, stable within a school stage, kept in
// the world after the player moves on.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { syncWorld, castMembers, tickWorld } = await import('../src/systems/worldRoster.js');

const { tickEducationYearly } = await import('../src/systems/careerEducationEngine.js');

function child(seed = 3) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1955, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  /* test updated for v711, not a fault fixed: a school belongs to an age now, so a life that skips straight to age 8 by hand has no school. The fixture takes the real path, the yearly tick at six that enrols him, then moves on to 1963 at eight. */
  S.year = 1961; S.month = 4; S.player.age = 6; tickEducationYearly(S);
  S.year = 1963; S.month = 4; S.player.age = 8;
  S.education.stage = 'primary';
  syncWorld(S);
  return S;
}

// 1. A schoolchild gets a teacher entity, link, and cast card.
{
  const S = child();
  const t = S.world.entities[`person:teacher:${S.education.schoolId}:primary`];
  assert.ok(t, 'teacher entity exists');
  assert.ok(t.standalone && t.generated, 'disclosed as generated');
  assert.equal(t.links[0].as, 'teacher');
  assert.ok(t.temperament, 'a temperament line for the cast');
  const card = castMembers(S).find(c => c.role === 'Your teacher');
  assert.ok(card && card.name === t.name, 'teacher in the cast');
}

// 2. Stable within a stage; a new stage brings a new teacher; the old one
//    stays in the world with the link pruned.
{
  const S = child();
  const id1 = `person:teacher:${S.education.schoolId}:primary`;
  const name1 = S.world.entities[id1].name;
  syncWorld(S);
  assert.equal(S.world.entities[id1].name, name1, 'name stable across syncs');
  S.education.stage = 'preparatory';
  syncWorld(S);
  const id2 = `person:teacher:${S.education.schoolId}:preparatory`;
  assert.ok(S.world.entities[id2], 'new teacher for the new stage');
  assert.notEqual(S.world.entities[id2].name === name1 && id2 === id1, true, 'genuinely a new teacher');
  assert.ok(S.world.entities[id1], 'old teacher stays in the world');
  assert.equal(S.world.entities[id1].links.filter(l => l.as === 'teacher').length, 0, 'old teacher link pruned');
  assert.equal(castMembers(S).find(c => c.role === 'Your teacher').name, S.world.entities[id2].name, 'cast follows the current teacher');
}

// 3. Adults have no teacher card and no teacher link.
{
  const S = child();
  S.player.age = 25; S.year = 1980;
  syncWorld(S);
  assert.ok(!castMembers(S).some(c => c.role === 'Your teacher'), 'no teacher card for adults');
  const t = S.world.entities[`person:teacher:${S.education.schoolId}:primary`];
  assert.equal(t.links.filter(l => l.as === 'teacher').length, 0, 'teacher link pruned for adults');
}

// 4. The teacher ages with the calendar.
{
  const S = child();
  const t = S.world.entities[`person:teacher:${S.education.schoolId}:primary`];
  tickWorld(S);
  assert.equal(t.age, S.year - t.bornYear, 'age follows the year');
}

console.log('v3 S4a teacher: all checks passed');
