import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';

/* v812 - THE STATE IS SAID ONCE, BY THE CHIP. Parent ruling, 6 Dec 2026: on a 390 card three statements of one fact make the
   card feel like it is padding itself. The chip "Nobody runs it" already says the state and the story note says why and what
   to do about it, so the placeholder line "Nobody has been hired as manager" is cut. What stays: the chip, the note, and the
   recorded quit - who left, when and why is a fact the chip does not carry. */
const shop = () => {
  const S = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.money.cash = 1e9; S.player.age = 30;
  const biz = createBusiness(S, 'roastery_chain', 'T', { runBy: 'self', mode: 'part_time' }).biz;
  S.career.businesses = [biz];
  biz.manager = null;
  return [S, biz];
};

test('v812 an unmanaged shop does not say "nobody is manager" three times', () => {
  const [S, biz] = shop();
  biz.ownerManaged = false;
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.ok(html.includes('Nobody runs it'), 'the chip still says the state');
  assert.ok(!html.includes('Nobody has been hired as manager'), 'the placeholder line is cut');
  assert.ok(html.includes('Unmanaged: no manager here'), 'the note that says why and what to do is kept');
});

test('v812 a manager who quit is still named, because the chip does not carry that', () => {
  const [S, biz] = shop();
  biz.ownerManaged = false;
  biz.lastManagerQuit = { name: 'Amina Mansour', reason: 'wanted a bigger wage', year: 1998, month: 3 };
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.ok(html.includes('Amina Mansour quit Mar 1998: wanted a bigger wage'), "the record prints in the screen's own words");
  assert.ok(!html.includes('Nobody has been hired as manager'), 'and the placeholder is gone here too');
});

test('v812 a managed shop still prints neither', () => {
  const [S, biz] = shop();
  biz.manager = { personId: null, wageLocal: 3000, loyalty: 70, skill: 60 };
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.ok(!html.includes('Nobody has been hired as manager'));
  assert.ok(!html.includes('Nobody runs it'));
});
