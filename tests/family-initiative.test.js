import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { buildFamilyAsk, tickFamilyInitiativeMonthly } = await import('../src/systems/familyInitiative.js');
const { recordMemory } = await import('../src/systems/npcMemory.js');

function adult(seed) {
  const S = createNewLifeState({ country: 'egy', seed, birthYear: 1990, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 5; S.player.age = 36; S.turn = 200;
  return S;
}
const lines = [];
const { familyPeople } = await import('../src/systems/familyInitiative.js');
const setContact = (S, turn) => familyPeople(S).forEach(p => { p.rel.lastContactTurn = turn; });

/* 1. Remembered let-down: ask references the recorded action. */
{
  const S = adult(5);
  const dad = S.people[S.relations.fatherId];
  recordMemory(S, dad, 'refused_help', 'You refused to help with the shop rent when he asked.', { resentment: 8 });
  const ask = tickFamilyInitiativeMonthly(S);
  assert.ok(ask, 'month produces an ask');
  assert.match(ask.text, /shop rent/);
  assert.ok(ask.text.includes(dad.firstName));
  assert.equal(S.familyInitiativeLastAsk.basis, 'memory:refused_help');
  assert.ok(S.activeScene?.key === 'family_initiative' || S.sceneQueue.some(s => s.key === 'family_initiative'), 'ask surfaces through existing scene mechanism');
  /* max one per month */
  assert.equal(tickFamilyInitiativeMonthly(S), null);
  lines.push(ask.text);
}
/* 2. Remembered favour. */
{
  const S = adult(7);
  const mum = S.people[S.relations.motherId];
  recordMemory(S, mum, 'helped_money', 'You paid for her clinic visits last winter without being asked twice.', { affection: 6 });
  const ask = buildFamilyAsk(S);
  assert.match(ask.text, /clinic visits/);
  lines.push(ask.text);
}
/* 3. No memory: silence since last contact is the real state fact. */
{
  const S = adult(11);
  setContact(S, S.turn - 7);
  const ask = buildFamilyAsk(S);
  assert.match(ask.text, /7 months since you last spoke/);
  lines.push(ask.text);
}
/* 4. No memory, recent contact, ageing parent. */
{
  const S = adult(13);
  const dad = S.people[S.relations.fatherId]; dad.age = 71;
  setContact(S, S.turn);
  const ask = buildFamilyAsk(S);
  assert.match(ask.text, /71/);
  lines.push(ask.text);
}
/* 5. Plain state fallback still names person, role and age. */
{
  const S = adult(17);
  setContact(S, S.turn);
  const ask = buildFamilyAsk(S);
  assert.ok(ask && ask.text.length > 40 && !/something|anything/.test(ask.text));
  lines.push(ask.text);
}
for (const l of lines) console.log('ASK:', l);
console.log('PASS family-initiative');
