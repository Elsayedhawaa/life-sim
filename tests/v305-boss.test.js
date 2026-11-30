// v3 S4c — the boss in the world: a roster person (they already act through
// the review and warning scenes), now in the cast and named in the story.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { castMembers } = await import('../src/systems/worldRoster.js');
const { storyLines } = await import('../src/systems/lifeStory.js');

function worker(seed = 9) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2010; S.month = 3; S.player.age = 40;
  S.people.boss1 = {
    id: 'boss1', firstName: 'Hassan', familyName: 'Mansour', fullName: 'Hassan Mansour',
    gender: 'm', age: 52, birthYear: 1958, alive: true, role: 'boss', relationLabel: 'Boss',
    nationality: 'egy', residenceCountry: 'egy',
  };
  S.relations.bossId = 'boss1';
  S.companies = { version: 1, byCountry: { egy: [{ id: 'c1', name: 'Port Authority', status: 'active', health: 62, founded: 1960 }] } };
  S.career.employed = true;
  S.career.job = { id: 'j1', companyId: 'c1', company: 'Port Authority', employer: 'Port Authority', bossId: 'boss1', hiredYear: 2000 };
  ensureExtendedState(S);
  return S;
}

// 1. The boss is a linked roster entity and a cast card carrying the firm's
//    health — the number that drives what the boss does next.
{
  const S = worker();
  const e = S.world.entities['person:boss1'];
  assert.ok(e, 'boss entity indexed');
  assert.equal(e.links.find(l => l.to === 'player')?.as, 'boss');
  const card = castMembers(S).find(c => c.role === 'Your boss');
  assert.ok(card, 'boss card in the cast');
  assert.equal(card.name, 'Hassan Mansour');
  assert.ok(!/\/100/.test(card.state || ''), 'v395: the firm health score is not shown on the card');
}

// 2. The story line names the boss.
{
  const S = worker();
  const line = storyLines(S).find(l => l.tab === 'work');
  assert.ok(line, 'work line present');
  assert.ok(line.text.includes('Hassan'), 'boss first name in the story');
  assert.ok(line.text.includes('Port Authority'), 'firm named');
}

// 3. A dead boss leaves the cast card; the employer card stays.
{
  const S = worker();
  S.people.boss1.alive = false; S.people.boss1.deathYear = 2009;
  ensureExtendedState(S);
  const cast = castMembers(S);
  assert.ok(!cast.some(c => c.role === 'Your boss'), 'no boss card for a dead boss');
  assert.ok(cast.some(c => c.role === 'Your employer'), 'employer card stays');
}

console.log('v3 S4c boss: all checks passed');
