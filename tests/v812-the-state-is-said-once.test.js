import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
import { renderManagerSectionHtml } from '../src/systems/businessManager.js';
import { unmanagedCardLine } from '../src/systems/businessCapacity.js';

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

/* v817, ruled by the owner: the "Unmanaged:" prefix is gone, so the test follows the wording the card now uses. What it holds is
   the thing that matters - on the card he opens the chip says the state once and the sentence carries the reason once, on the
   manager desk the desk's own "No manager" line prints once beside the sentence, nothing prints the old label, and the
   placeholder is gone. The team tab is left alone: state without the reason is how that tab was before v811. */
const times = (html, text) => (text ? html.split(text).length - 1 : 0);

test('v812 an unmanaged shop says the state once and the reason once, and not the placeholder', () => {
  const [S, biz] = shop();
  biz.ownerManaged = false;
  const html = renderBusinessWorkspace(S, biz, 'overview');
  const line = unmanagedCardLine(S, biz);
  assert.equal(times(html, 'Nobody runs it'), 1, 'the chip says the state, once');
  assert.equal(times(html, line.sentence), 1, 'and the sentence carries the reason, once: ' + line.sentence);
  assert.ok(!html.includes('Unmanaged'), 'nothing prints the old label');
  assert.ok(!html.includes('Nobody has been hired as manager'), 'the placeholder line is cut');
});

test('v812 the manager desk says it once, in its own line and in the sentence', () => {
  const [S, biz] = shop();
  biz.ownerManaged = false;
  const html = renderManagerSectionHtml(S, biz);
  const line = unmanagedCardLine(S, biz);
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.equal((text.match(/No manager/gi) || []).length, 1, 'the desk prints its own "No manager" line, once');
  assert.equal(times(html, line.sentence), 1, 'and the sentence once: ' + line.sentence);
  assert.ok(!html.includes('Unmanaged'), 'nothing prints the old label');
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
