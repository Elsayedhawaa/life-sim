/* Batch21 gate slice A: the two batch20 text-cut reds, fixed at root.
   The goals card keeps its pinned line in short form, and the middle
   trust says its real limit (small, from parents' savings) as well as
   the payout ages — including a save written with the batch20 wording.
   Whole sentences asserted, not loose substrings. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { familyTrustRecord } from '../src/systems/familyFortune.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const ok = (c, m) => { assert.ok(c, m); console.log('ok -', m); };
const v = await import('../src/ui/views.js');

const S = createNewLifeState({ country: 'egy', seed: 77, birthYear: 1996, familyTier: 'middle' });
ensureExtendedState(S);
S.player.age = 30; S.age = 30; S.year = 2026; S.money.cash = 10000000;

const life = v.renderLifeTabHtml(S, {});
ok(life.includes('Your goals, and your Legacy Score as it stands today.'),
  'goals card line whole: short, pinned words kept');
ok(/Why your Legacy Score is \d+\/100:/.test(life), 'goals card reasons heading kept');

const tr = familyTrustRecord(S);
ok(tr.kind === 'middle', 'middle trust record');
ok(tr.conditions === "Small fund from your parents' savings. Pays 25% at 18, 25% at 21, the rest at 25.",
  'middle trust conditions whole: ' + tr.conditions);

/* a save written under the batch20 wording gets the limit back */
S.familyTrust.conditions = 'Pays 25% at 18, 25% at 21, the rest at 25.';
const tr2 = familyTrustRecord(S);
ok(tr2.conditions === "Small fund from your parents' savings. Pays 25% at 18, 25% at 21, the rest at 25.",
  'batch20-worded middle trust upgraded: ' + tr2.conditions);

console.log('batch21 gate: all ok');
