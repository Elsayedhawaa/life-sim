// Spouse and boss initiative, remodelled: they act from traits and the record, remember
// how the player answered, and the consequences compound. A spouse refused twice stops
// asking for small things; a boss evaded on a dip names the year he asked before; a
// future talk kept at arm's length is not offered again; nobody unnamed, separated or
// dead is invented into a scene; and a pressing ask is heard before a pleasant one.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { spouseWant, bossNotice, tickHouseholdInitiative } = await import('../src/systems/householdInitiative.js');

const traits = (over = {}) => ({ warmth: 50, pride: 50, materialism: 50, traditionalism: 50, ambition: 50, reliability: 50, ...over });
const life = () => {
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S); S.year = 2026; S.month = 6; S.player.age = 40; S.money.cash = 200000;
  S.people = S.people || {};
  S.people['sp1'] = { id: 'sp1', firstName: 'Nadia', fullName: 'Nadia Fahmy', alive: true, age: 38, gender: 'f', traits: traits(), rel: { affection: 70, trust: 60, resentment: 0, memories: [] } };
  S.people['boss1'] = { id: 'boss1', firstName: 'Karim', fullName: 'Karim Adel', alive: true, age: 52, gender: 'm', traits: traits(), rel: { affection: 50, respect: 50, trust: 50, resentment: 0, memories: [] } };
  S.relations.spouseIds = ['sp1'];
  S.relations.childIds = [];
  S.career.job = { employer: 'Delta Bank', title: 'Clerk', weeklyHours: 40, startYear: 2020, monthsInRole: 12, monthsAtFirm: 60, performance: 68, workMode: 'normal', bossId: 'boss1' };
  return S;
};
const sceneOf = (S, prefix) => (S.activeScene && String(S.activeScene.key || '').startsWith(prefix) ? S.activeScene : null)
  || (S.sceneQueue || []).find(x => String(x.key || '').startsWith(prefix));

/* 1. refused twice, she does not ask for a weekend: she asks to talk, naming the years */
{
  const S = life();
  S.people.sp1.traits = traits({ pride: 85, warmth: 30 });
  S.people.sp1.rel.affection = 50; S.people.sp1.rel.resentment = 35;
  S.people.sp1.rel.memories = [
    { kind: 'neglected', summary: 'Asked for a hand at home; you said not this month.', year: 2025 },
    { kind: 'neglected', summary: 'Asked for your time; you said not this month.', year: 2024 },
  ];
  const w = spouseWant(S);
  assert.equal(w.key, 'talk', 'the small asks stop after two refusals: ' + JSON.stringify(w));
  assert.match(w.text, /2024 and 2025/, 'and she names the years she was put off: ' + w.text);
  assert.equal(w.priorRefusals, 2);
}

/* 2. a weekend is only asked for by a marriage that is well; otherwise silence lets the boss in */
{
  const S = life();
  assert.equal(spouseWant(S).key, 'weekend', 'contented marriage, weekend ask');
  S.people.sp1.traits = traits({ pride: 85 });
  assert.equal(spouseWant(S), null, 'a proud spouse does not propose weekends');
  S.people.sp1.traits = traits();
  S.people.sp1.rel.affection = 50; S.people.sp1.rel.resentment = 10;
  assert.equal(spouseWant(S), null, 'lukewarm and carrying resentment: no pleasant ask invented');
  S.people.sp1.rel.resentment = 35;
  assert.equal(spouseWant(S).key, 'talk', 'resentment that high is a talk, not a weekend');
  S.people.sp1.rel.affection = 70; S.people.sp1.rel.resentment = 5;
  S.people.sp1.rel.memories = [{ kind: 'neglected', summary: 'Asked for a weekend away; you said not this month.', year: 2025 }];
  assert.equal(spouseWant(S), null, 'a refusal still standing blocks the weekend ask');
  S.people.sp1.rel.memories.unshift({ kind: 'proud_moment', summary: 'Asked for your time; you made the time.', year: 2026 });
  assert.equal(spouseWant(S).key, 'weekend', 'repaired since, she can ask again');
}

/* 3. traits shape the overtime ask: ambition tolerates it, pride makes asking cost */
{
  const S = life();
  S.career.job.workMode = 'overtime';
  S.people.sp1.traits = traits({ ambition: 80 });
  assert.notEqual(spouseWant(S)?.key, 'time', 'an ambitious spouse keeping her own long week does not begrudge his');
  S.people.sp1.traits = traits({ pride: 85 });
  const w = spouseWant(S);
  assert.equal(w.key, 'time');
  assert.match(w.text, /Asking is not easy for her/, 'and the line knows asking cost her: ' + w.text);
}

/* 4. nobody invented: separated, unnamed spouse, unnamed child */
{
  const S = life();
  S.people.sp1.relationshipProgress = { stage: 'separated' };
  assert.equal(spouseWant(S), null, 'a separated spouse is the reconcile ground, not a weekend');
  delete S.people.sp1.relationshipProgress;
  S.people.kid1 = { id: 'kid1', alive: true, age: 2 };
  S.relations.childIds = ['kid1'];
  assert.notEqual(spouseWant(S)?.key, 'hand', 'an unnamed child is never "undefined is 2"');
  delete S.people.sp1.firstName;
  assert.equal(spouseWant(S), null, 'no named spouse, no ask');
}

/* 5. refusing is remembered and compounds; making the time after refusals repairs more */
{
  const first = life();
  tickHouseholdInitiative(first);
  const r0 = first.people.sp1.rel.resentment;
  sceneOf(first, 'household_spouse_').choices[1].effect(first);
  const firstCost = first.people.sp1.rel.resentment - r0;
  assert.ok(first.people.sp1.rel.memories.some(m => m.kind === 'neglected' && /said not this month/.test(m.summary)),
    'the refusal is on her record, in a kind other systems read');
  assert.ok(first.people.sp1.mind.history.some(h => h.result === 'put it off'), 'and in the mind history spouseAutonomy keeps');

  const third = life();
  third.people.sp1.traits = traits({ pride: 85 });
  third.people.sp1.rel.affection = 50;
  third.people.sp1.rel.memories = [
    { kind: 'neglected', summary: 'Asked for your time; you said not this month.', year: 2025 },
    { kind: 'neglected', summary: 'Asked for your time; you said not this month.', year: 2024 },
  ];
  tickHouseholdInitiative(third);
  const scene = sceneOf(third, 'household_spouse_');
  assert.equal(scene.choices[1].label, 'Put it off again', 'the button knows it is not the first time');
  const r1 = third.people.sp1.rel.resentment;
  scene.choices[1].effect(third);
  assert.ok(third.people.sp1.rel.resentment - r1 > firstCost,
    `a third refusal of a proud spouse lands harder (${third.people.sp1.rel.resentment - r1}) than a first (${firstCost})`);

  const repair = life();
  repair.people.sp1.rel.affection = 50; repair.people.sp1.rel.resentment = 30;
  repair.people.sp1.rel.memories = [
    { kind: 'neglected', summary: 'Asked for your time; you said not this month.', year: 2025 },
    { kind: 'neglected', summary: 'Asked for your time; you said not this month.', year: 2024 },
  ];
  tickHouseholdInitiative(repair);
  sceneOf(repair, 'household_spouse_').choices[0].effect(repair);
  assert.ok(repair.people.sp1.rel.resentment <= 30 - 8, 'making the time after refusals repairs more than a first yes');
  assert.ok(repair.people.sp1.rel.memories.some(m => m.kind === 'proud_moment' && /made the time/.test(m.summary)),
    'and the yes is remembered too');
  assert.ok((repair.journal || []).some(e => /made the time Nadia asked for/.test(e.text || '')), 'journal names Nadia');
}

/* 6. the boss choices follow the notice and name the boss; evasion is remembered */
{
  const S = life();
  S.relations.spouseIds = [];
  S.career.job.performance = 38;
  const q = tickHouseholdInitiative(S);
  assert.equal(q.kind, 'boss');
  const scene = sceneOf(S, 'household_boss_');
  assert.equal(scene.speakerId, 'boss1', 'the scene speaks with the boss on the record');
  assert.match(scene.choices[0].label, /Explain what has changed/, 'a dip offers an explanation, not "say what you want"');
  const perf0 = S.career.job.performance, respect0 = S.people.boss1.rel.respect;
  scene.choices[1].effect(S);
  assert.ok(S.people.boss1.rel.memories.some(m => m.kind === 'neglected' && /the dip/.test(m.summary)),
    'the evasion is on his record');
  assert.ok((S.journal || []).some(e => /Karim asked about the dip at Delta Bank/.test(e.text || '')),
    'journal names Karim, not only the firm: ' + JSON.stringify(S.journal?.[0]?.text));
  const firstPerfCost = perf0 - S.career.job.performance;

  S.year = 2027; S.career.job.performance = 36;
  const again = bossNotice(S);
  assert.match(again.text, /asked in 2026 too, and got no answer/, 'he names the year he asked before: ' + again.text);
  tickHouseholdInitiative(S);
  const scene2 = sceneOf(S, 'household_boss_');
  const perf1 = S.career.job.performance;
  scene2.choices[1].effect(S);
  assert.ok(perf1 - S.career.job.performance > firstPerfCost, 'evading twice costs more than evading once');
  assert.ok(S.people.boss1.rel.respect < respect0, 'and his respect has gone with it');
}

/* 7. a future talk kept at arm's length is not offered again; "temporary" hours are checked */
{
  const S = life();
  S.relations.spouseIds = [];
  S.career.job.performance = 85;
  tickHouseholdInitiative(S);
  sceneOf(S, 'household_boss_').choices[1].effect(S);
  S.year = 2027;
  assert.equal(bossNotice(S), null, 'he opened that door once; the next move is the player\'s');

  const H = life();
  H.relations.spouseIds = [];
  H.career.job.performance = 65; H.career.job.workMode = 'overtime'; H.career.job.monthsAtFirm = 14;
  tickHouseholdInitiative(H);
  const hs = sceneOf(H, 'household_boss_');
  assert.match(hs.choices[0].label, /temporary/, 'the hours question offers the honest answer');
  hs.choices[0].effect(H);
  assert.ok((H.journal || []).some(e => /told Karim at Delta Bank the overtime was temporary/.test(e.text || '')),
    'journal names Karim: ' + JSON.stringify(H.journal?.[0]?.text));
  H.year = 2027;
  assert.match(bossNotice(H).text, /in 2026 you said it was temporary/, 'still on overtime a year on, he says so');
}

/* 8. dead, unnamed or self as boss is silence; no boss person at all keeps the firm notice */
{
  const S = life();
  S.career.job.performance = 38;
  S.people.boss1.alive = false;
  assert.equal(bossNotice(S), null, 'a dead boss notices nothing');
  S.people.boss1.alive = true; delete S.people.boss1.firstName;
  assert.equal(bossNotice(S), null, 'an unnamed boss is not "Your manager"');
  S.career.job.bossId = 'player';
  assert.equal(bossNotice(S), null, 'the player does not summon himself');
  delete S.career.job.bossId;
  assert.equal(bossNotice(S).want, 'an explanation', 'old saves with no boss person keep the firm-named notice');
}

/* 9. a pressing ask beats a pleasant one, either side of the house */
{
  const S = life(); /* spouse: weekend (pleasant); boss: dip (pressing) */
  S.career.job.performance = 38;
  assert.equal(tickHouseholdInitiative(S).kind, 'boss', 'the dip is heard before the weekend');
  const T = life(); /* spouse: a hand (pressing); boss: future (pleasant) */
  T.people.kid1 = { id: 'kid1', firstName: 'Omar', alive: true, age: 2 };
  T.relations.childIds = ['kid1'];
  T.career.job.performance = 85;
  assert.equal(tickHouseholdInitiative(T).kind, 'spouse', 'the hand at home is heard before the future talk');
}

/* 10. a queued scene that outlives the marriage or the job does nothing when clicked */
{
  const S = life();
  tickHouseholdInitiative(S);
  const scene = sceneOf(S, 'household_spouse_');
  S.relations.spouseIds = [];
  const journalBefore = (S.journal || []).length;
  scene.choices[0].effect(S);
  assert.equal((S.journal || []).length, journalBefore, 'no journal line for a marriage that has ended');
  assert.equal(S.people.sp1.rel.memories.length, 0, 'and no memory written into it');

  const B = life();
  B.relations.spouseIds = [];
  B.career.job.performance = 38;
  tickHouseholdInitiative(B);
  const bs = sceneOf(B, 'household_boss_');
  B.career.job = { employer: 'Other Firm', performance: 38, monthsAtFirm: 2, workMode: 'normal' };
  const bj = (B.journal || []).length;
  bs.choices[0].effect(B);
  assert.equal((B.journal || []).length, bj, 'no answer recorded at a firm he has left');
  assert.equal(B.people.boss1.rel.memories.length, 0);
}
console.log('household-initiative-memory ok');
