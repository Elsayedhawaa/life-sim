import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { askParentsHousehold, askPreview, parentsHousehold } from '../src/systems/familyFortune.js';
import { openAskHelpScene } from '../src/systems/soulEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };

function life({ affection = 50, trust = 50, respect = 50, resentment = 0, savingsEach = 500000, age = 30 } = {}) {
  const S = createNewLifeState({ country: 'egy', birthYear: 1996, seed: 11, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = age; S.age = age;
  S.money.cash = 500; S.money.savings = 0; S.activeScene = null;
  const father = S.people[S.relations.fatherId], mother = S.people[S.relations.motherId];
  for (const p of [father, mother]) {
    p.alive = true; p.residenceCountry = 'egy';
    p.career = p.career || {}; p.career.savingsLocal = savingsEach;
    Object.assign(p.rel, { affection, trust, respect, resentment, memories: [] });
  }
  return { S, father, mother };
}
const rels = ({ father, mother }) => [father, mother].map(p => ({ ...p.rel }));

/* Respect alone changes a medium ask: Egypt 2026 rent 11,000, medium up to 66,000. */
{
  const low = life({ respect: 20 }), high = life({ respect: 86 });
  ok(parentsHousehold(low.S).standing === 41, 'standing weights respect 20 at 30%');
  ok(parentsHousehold(high.S).standing === 61, 'standing weights respect 86 at 30%');
  const a = askParentsHousehold(low.S, low.father, { amountLocal: 40000 });
  const b = askParentsHousehold(high.S, high.father, { amountLocal: 40000 });
  ok(!a.ok && b.ok && b.amount === 40000, `respect 20 refused, respect 86 granted same medium ask (${a.msg} | ${b.msg})`);
}

/* Large weak refused for size, naming what he could have had; large strong granted. */
{
  const weak = life();
  const before = rels(weak);
  const r = askParentsHousehold(weak.S, weak.father, { amountLocal: 100000 });
  ok(!r.ok && r.msg === 'Your father said no. You asked for 100,000 EGP and the two of you are not close enough for that. He would have given 16,500 EGP.',
    'large weak size line: ' + r.msg);
  ok(weak.father.rel.respect === before[0].respect - 6 && weak.father.rel.resentment === before[0].resentment + 3,
    'large refusal costs 6 respect and 3 resentment');
  ok(weak.father.rel.affection === before[0].affection, 'large refusal does not raise affection');
  ok(weak.father.rel.memories[0].kind === 'refused_help' && weak.father.rel.memories[0].amountLocal === 100000,
    'refusal writes refused_help carrying amount');
  const again = askParentsHousehold(weak.S, weak.mother, { amountLocal: 1000 });
  ok(again.alreadyDecided && again.msg === 'Your parents already decided this month. Asking the other one does not change it. You can ask again next month.',
    'already decided line: ' + again.msg);
}
{
  const strong = life({ affection: 90, trust: 90, respect: 90 });
  const before = rels(strong);
  const r = askParentsHousehold(strong.S, strong.father, { amountLocal: 100000 });
  ok(r.ok && r.amount === 100000, 'large strong granted exact amount');
  ok(r.msg === 'Your father gave you 100,000 EGP. It is a big ask, and he said yes because of how things stand between you.',
    'large grant line: ' + r.msg);
  ok(strong.father.rel.respect === before[0].respect - 1 && strong.father.rel.affection === before[0].affection,
    'grant costs 1 respect, no affection');
  ok(strong.father.rel.memories[0].kind === 'helped_money' && strong.father.rel.memories[0].amountLocal === 100000
    && strong.father.rel.memories[0].summary === 'Gave you 100,000 EGP in June for the money you asked for.',
    'grant deed names the money: ' + strong.father.rel.memories[0].summary);
}

/* Named amount, not old ceiling; small grant line and ordinary refusal cost. */
{
  const x = life({ affection: 90, trust: 90, respect: 90 });
  const r = askParentsHousehold(x.S, x.father, { amountLocal: 4500 });
  ok(r.ok && r.amount === 4500 && r.msg === 'Your father gave you 4,500 EGP. It was a small ask and he did not think twice.',
    'small grant exact named amount: ' + r.msg);
}
{
  const x = life({ respect: 20 });
  const before = rels(x);
  const r = askParentsHousehold(x.S, x.father, { amountLocal: 40000 });
  ok(!r.ok && x.father.rel.respect === before[0].respect - 4 && x.father.rel.resentment === before[0].resentment + 2
    && x.father.rel.affection === before[0].affection, 'ordinary refusal costs 4 respect and 2 resentment, no affection');
}

/* Above 35% capacity: money line. Cut off: broken-relationship line. */
{
  const x = life({ affection: 90, trust: 90, respect: 90, savingsEach: 9000 });
  const r = askParentsHousehold(x.S, x.father, { amountLocal: 40000 });
  ok(!r.ok && r.msg === 'Your father said no. Together your parents hold about 18,000 EGP and you asked for 40,000 EGP. There is nothing spare to send.',
    'capacity line: ' + r.msg);
}
{
  const x = life({ affection: 90, trust: 90, respect: 90, resentment: 90 });
  const r = askParentsHousehold(x.S, x.father, { amountLocal: 40000 });
  ok(!r.ok && r.msg === 'Your father said no. The two of you are cut off from each other, and no money moves until that is repaired. This is not about what he can afford.',
    'cut-off line: ' + r.msg);
}

/* Deed line replaces ordinary refusal within 24 months; ordinary line without it. */
for (const withDeed of [true, false]) {
  const x = life({ affection: 90, trust: 90, respect: 90 });
  parentsHousehold(x.S).rec.misuse = true;
  if (withDeed) x.father.rel.memories.unshift({ id: 'mem_test', year: 2026, month: 3, turn: 1,
    kind: 'helped_money', summary: 'Gave you 12,000 in March for the money you asked for.', weight: 1, amountLocal: 12000 });
  const r = askParentsHousehold(x.S, x.father, { amountLocal: 40000 });
  if (withDeed) ok(!r.ok && r.msg === 'Your father said no. He has not forgotten the 12,000 EGP he gave you in March, and he is not doing it again this year.',
    'deed line: ' + r.msg);
  else ok(!r.ok && /already asked 0 times this year/.test(r.msg), 'ordinary line without deed: ' + r.msg);
}

/* Ask screen: one question, three quick picks, custom field. */
{
  const x = life({ affection: 90, trust: 90, respect: 90 });
  const pre = askPreview(x.S, x.father);
  ok(pre.question === 'How much do you ask for?' && pre.quickPicks.length === 3
    && pre.quickPicks[0].amount === 16500 && pre.quickPicks[1].amount === 66000 && pre.quickPicks[2].amount === 132000,
    'preview quick picks are small, six months rent, big');
  const scene = openAskHelpScene(x.S, x.father.id, true);
  ok(/How much do you ask for\?/.test(scene.text) && scene.amountInput?.id === 'scene-amount-input',
    'ask scene asks amount and carries custom field');
  ok(scene.choices.slice(0, 4).map(c => c.label).join(' | ').includes('Six months of rent')
    && scene.choices[3].label === 'Ask for another amount', 'scene has quick picks plus another amount');
  x.S._sceneAmountInput = '23456';
  scene.choices[3].effect(x.S);
  ok(x.S.parentsHousehold.lastDecision.amount === 23456, 'custom field amount is the amount granted');
}
console.log('parents ask respect/amount: all assertions passed');
