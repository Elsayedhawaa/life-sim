import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { generateContextualLine, rememberDeed, buildFamilyBackingScene } = await import('../src/systems/soulEngine.js');
const { npcReactionLine, npcMoneyAskMakesSense, REACTION_PATTERN_COUNT } = await import('../src/systems/npcReaction.js');
const { MEMORY_CAP, getMemories } = await import('../src/systems/npcMemory.js');

/* One fixture: Cairo 2026, a 34-year-old brother asking for 40,000 EGP
   toward a marriage apartment deposit. Only traits/history/money change. */
function fixture(traits = {}, memories = [], opts = {}) {
  const S = createNewLifeState({ country: 'egy', seed: 5, birthYear: 1990 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.city = 'Cairo'; S.player.age = 36;
  S.money.cash = opts.playerCash ?? 200000; S.money.savings = opts.playerSavings ?? 0;
  const p = createPerson(S, { firstName: 'Karim', familyName: 'Hassan', gender: 'm', age: 34, nationality: 'egy' });
  p.id = 'brother1'; S.people[p.id] = p; S.relations.siblingIds = [p.id];
  p.role = 'sibling'; p.relationLabel = 'Your brother';
  p.residenceCountry = 'egy'; p.city = 'Cairo';
  p.traits = { warmth: 50, pride: 50, materialism: 50, traditionalism: 50, ambition: 50, reliability: 50, ...traits };
  p.rel = { ...p.rel, affection: 65, trust: 60, respect: 55, resentment: opts.resentment ?? 10, memories, promises: [] };
  p.career = { ...p.career, title: 'Teacher', savingsLocal: opts.savings ?? 8000, monthlyIncomeNative: 12000 };
  delete p.mind;
  return [S, p];
}
const ask = { kind: 'ask_money', amount: 40000, purpose: 'covering marriage apartment deposits' };

/* Same situation, three different people: three different lines. */
const lines = {};
for (const [name, traits] of [['warm', { warmth: 90 }], ['proud', { pride: 90, warmth: 25 }], ['materialistic', { materialism: 90, warmth: 30 }]]) {
  const [S, p] = fixture(traits);
  lines[name] = npcReactionLine(S, p, ask);
  console.log(`${name} brother asks: ${lines[name]}`);
  assert.ok(lines[name].includes('40,000') || lines[name].includes('40000'), `${name} line names the amount`);
}
assert.equal(new Set(Object.values(lines)).size, 3, 'trait changes the line');

/* Same person, before and after a remembered refusal: the line changes
   and names the history. Deterministic under the fixed seed. */
{
  const [S, p] = fixture({ warmth: 85 });
  const before = npcReactionLine(S, p, ask);
  assert.equal(npcReactionLine(S, p, ask), before, 'deterministic under a fixed seed');
  rememberDeed(S, p, 'refused_help', 'Could not lend money when he asked.', { affection: -8, resentment: 6 });
  const after = npcReactionLine(S, p, ask);
  console.log(`warm brother before refusal: ${before}`);
  console.log(`warm brother after refusal:  ${after}`);
  assert.notEqual(after, before, 'history changes the line');
  assert.match(after, /said no|remember/i, 'memory is read back');
  assert.match(generateContextualLine(S, p), /said no|remember/i, 'contextual line reads memory back');
}

/* A wealthy brother does not beg; nobody asks a broke player; a needy
   brother asking an able player makes sense. */
{
  const [S, rich] = fixture({ materialism: 90 }, [], { savings: 5000000 });
  assert.equal(npcMoneyAskMakesSense(S, rich, 40000), false, 'wealthy brother does not ask');
  const [S2, needy] = fixture({}, [], { playerCash: 500, playerSavings: 0 });
  assert.equal(npcMoneyAskMakesSense(S2, needy, 40000), false, 'broke player is not asked');
  const [S3, needy2] = fixture({});
  assert.equal(npcMoneyAskMakesSense(S3, needy2, 40000), true, 'needy brother, able player: ask makes sense');
  const scene = buildFamilyBackingScene(S3, { personId: needy2.id, amount: 40000, country: 'egy', year: 2026, purpose: 'covering marriage apartment deposits' });
  assert.match(scene.text, /"/, 'ask scene carries his spoken line');
  console.log(`ask scene: ${scene.text}`);
}

/* One memory cap: many small memories prune to MEMORY_CAP, and the second
   writer no longer truncates the same array at 24. */
{
  const [S, p] = fixture({});
  for (let i = 0; i < 9; i++) rememberDeed(S, p, 'visited', `Visit number ${i}.`, { affection: 1 });
  assert.ok(getMemories(p).length <= MEMORY_CAP, `memories capped at ${MEMORY_CAP}, kept ${getMemories(p).length}`);
  const social = fs.readFileSync(new URL('../src/systems/socialEnergy.js', import.meta.url), 'utf8');
  assert.ok(!/memories\.length = 24/.test(social), 'no second 24 cap');
  assert.match(social, /pruneMemories\(person\)/, 'social writer uses the one cap');
}

/* No new event cards: the event-data id count is the Phase 3 baseline. */
{
  const dir = new URL('../src/data/', import.meta.url);
  let count = 0;
  let all = '';
  for (const f of fs.readdirSync(dir).filter(f => /^events.*\.js$/.test(f))) {
    const text = fs.readFileSync(new URL(f, dir), 'utf8');
    all += text;
    count += (text.match(/id: '/g) || []).length;
  }
  /* Three filler cards cut by ruling, named so the next deletion must say which:
     ev_life_mosquito_night, ev_life_stained_shirt, ev_life_wrong_parcel. */
  for (const cut of ['ev_life_mosquito_night', 'ev_life_stained_shirt', 'ev_life_wrong_parcel']) {
    assert.ok(!all.includes(`id: '${cut}'`), `cut card ${cut} is absent`);
  }
  assert.equal(count, 592, `event card ids unchanged (got ${count})`);
}

console.log(`reaction patterns: ${REACTION_PATTERN_COUNT} (was about 10 dialogue templates + 5 advice lines)`);
assert.ok(REACTION_PATTERN_COUNT >= 60, 'pattern registry is materially larger than the old generator');
console.log('PASS remodel-phase4-reactions-dialogue');
