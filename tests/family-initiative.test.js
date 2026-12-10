import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { buildFamilyAsk, tickFamilyInitiativeMonthly, askHasReason } = await import('../src/systems/familyInitiative.js');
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
  assert.ok(S.familyInitiativeLastAsk.basis.startsWith('memory:refused_help'));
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
/* 4. Age alone never triggers an ask: a 71-year-old father with recent
   contact and no record produces no age/papers line. */
{
  const S = adult(13);
  const dad = S.people[S.relations.fatherId]; dad.age = 71;
  setContact(S, S.turn);
  const ask = buildFamilyAsk(S);
  assert.ok(!ask || (ask.basis !== 'parent-papers' && !/71|aged \d|papers|is \d+ now/.test(ask.text)),
    'age-only fallback produces no such line: ' + (ask && ask.text));
  if (ask) lines.push(ask.text);
}
/* 5. Plain state fallback still names person and role, never age. */
{
  const S = adult(17);
  setContact(S, S.turn);
  const ask = buildFamilyAsk(S);
  assert.ok(ask && askHasReason(ask) && !/something|anything|aged \d/.test(ask.text), ask && ask.text);
  lines.push(ask.text);
}


/* 6. A line with no want/reason from the record fails. */
assert.equal(askHasReason({ text: 'Your father asks to see you this month and hear how your life is going.' }), false);
assert.equal(askHasReason({ want: 'a visit', reason: '', basis: 'state:father', text: 'asks for a visit' }), false);
assert.equal(askHasReason({ want: 'your help writing down who to call and where the important papers are, in case of illness', reason: 'ageing parent sorting papers', basis: 'parent-papers', text: 'Your father is 71 now and asks for your help writing down who to call and where the important papers are, in case of illness.' }), false, 'age-only line fails');
/* 7. Repetition: answering consumes the memory; same person+basis never twice in a row. */
{
  const S = adult(5);
  const dad = S.people[S.relations.fatherId];
  recordMemory(S, dad, 'refused_help', 'You refused to help with the shop rent when he asked.', { resentment: 8 });
  const seen = [];
  for (let i = 0; i < 4; i++) {
    S.month = 5 + i;
    const ask = tickFamilyInitiativeMonthly(S);
    if (!ask) continue; /* null rather than a repeat inside the window */
    assert.ok(askHasReason(ask), ask.text);
    assert.ok(!seen.some(prev => prev.personId === ask.personId && (prev.basis === ask.basis || prev.want === ask.want)), 'no same person+basis/want repeated inside the window');
    seen.push(ask);
    const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
    if (scene) { scene.choices[0].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene); }
    S.turn += 1;
  }
  assert.equal(seen.filter(a => a.basis.startsWith('memory:refused_help')).length, 1, 'answered memory asked once only');
  lines.push(...seen.map(a => a.text));
}
/* 8. Fresh life: turn-0 contact stamp is not silence. No gap claimed. */
{
  const S = adult(5);
  assert.ok(familyPeople(S).every(p => !p.rel.lastContactTurn), 'fresh life has no prior contact record');
  const ask = buildFamilyAsk(S);
  assert.ok(!ask || (!/months since you last spoke/.test(ask.text) && !String(ask.basis).startsWith('quiet:')),
    'no silence claim from turn zero: ' + (ask && ask.text));
  if (ask) lines.push(ask.text);
}
/* 9. Repeat window across months, not consecutive only: 8 months answering
   properly; same person+basis/want never repeats inside 6 months, and the
   state fallback does not return verbatim every other month. */
{
  const S = adult(5);
  const dad = S.people[S.relations.fatherId];
  recordMemory(S, dad, 'refused_help', 'You refused to help with the shop rent when he asked.', { resentment: 8 });
  const seen = [];
  for (let i = 0; i < 8; i++) {
    S.month = 5 + i; if (S.month > 12) { S.month -= 12; S.year += 1; }
    const period = S.year * 12 + S.month;
    const ask = tickFamilyInitiativeMonthly(S);
    if (ask) {
      for (const prev of seen) {
        if (period - prev.period < 6) {
          assert.ok(!(prev.personId === ask.personId && (prev.basis === ask.basis || prev.want === ask.want)),
            `repeat inside 6-month window at month ${i}: ${ask.text}`);
          assert.notEqual(prev.text, ask.text, 'verbatim repeat inside window');
        }
      }
      seen.push({ period, ...ask });
      const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
      if (scene) { scene.choices[0].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene); }
    }
    S.turn += 1;
  }
  console.log('REPRO 8 months:', seen.map(a => a.period + ' ' + a.text).join(' | ') || '(none)');
  lines.push(...seen.map(a => a.text));
}
/* 10. Put it off: first small cost + one retry, second resentment + stops. */
{
  const S = adult(5);
  const dad = S.people[S.relations.fatherId];
  recordMemory(S, dad, 'refused_help', 'You refused to help with the shop rent when he asked.', { resentment: 8 });
  const putOff = () => {
    const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
    assert.ok(scene, 'ask scene present');
    scene.choices[1].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene);
  };
  let ask = tickFamilyInitiativeMonthly(S);
  assert.ok(ask.basis.startsWith('memory:refused_help'));
  const resentBefore = dad.rel.resentment;
  putOff();
  assert.ok(dad.rel.resentment > resentBefore, 'first put-off costs resentment');
  S.month += 1; S.turn += 1;
  ask = tickFamilyInitiativeMonthly(S);
  assert.ok(ask && ask.basis.startsWith('memory:refused_help') && /asked before and was put off/.test(ask.text),
    'person tries once more, saying so: ' + (ask && ask.text));
  putOff();
  assert.ok(dad.rel.resentment >= resentBefore + 16, 'second put-off turns into resentment');
  for (let i = 0; i < 4; i++) {
    S.month += 1; S.turn += 1;
    const later = tickFamilyInitiativeMonthly(S);
    assert.ok(!later || !later.basis.startsWith('memory:refused_help'), 'stopped asking after second put-off');
    const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
    if (scene) { scene.choices[0].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene); }
  }
}
for (const l of lines) console.log('ASK:', l);
console.log('PASS family-initiative');

/* 11. Pass condition: 18 months answering, no memories — an ask every
   month, more than four distinct lines, no repeat inside 6 months. */
{
  const S = adult(5);
  const seen = [];
  for (let i = 0; i < 18; i++) {
    const period = S.year * 12 + S.month;
    const ask = tickFamilyInitiativeMonthly(S);
    assert.ok(ask, 'month ' + (i + 1) + ' produces an ask');
    assert.ok(askHasReason(ask), ask.text);
    for (const prev of seen) if (period - prev.period < 6) {
      assert.ok(!(prev.personId === ask.personId && (prev.basis === ask.basis || prev.want === ask.want)),
        'repeat inside window month ' + (i + 1) + ': ' + ask.text);
    }
    seen.push({ period, ...ask });
    const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
    scene.choices[0].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene);
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } S.turn += 1;
  }
  assert.ok(new Set(seen.map(a => a.text)).size > 4, 'distinct lines: ' + new Set(seen.map(a => a.text)).size);
  console.log('18-MONTH LINES:');
  seen.forEach((a, i) => console.log((i + 1) + '. ' + a.text));
  lines.push(...seen.map(a => a.text));
}
/* 12. Putting everything off for 12 months must not silence the family:
   asks continue after month 9. */
{
  const S = adult(5);
  let asksAfter9 = 0;
  for (let i = 0; i < 12; i++) {
    const ask = tickFamilyInitiativeMonthly(S);
    assert.ok(ask, 'put-off month ' + (i + 1) + ' still produces an ask');
    if (i >= 9) asksAfter9 += 1;
    const scene = S.activeScene?.key === 'family_initiative' ? S.activeScene : S.sceneQueue.find(s => s.key === 'family_initiative');
    scene.choices[1].effect(S); S.activeScene = null; S.sceneQueue = S.sceneQueue.filter(s => s !== scene);
    S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } S.turn += 1;
  }
  assert.ok(asksAfter9 > 0, 'asks continue after month 9');
}
