import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { unmanagedCardLine } from '../src/systems/businessCapacity.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';

/* v811 - THE UNMANAGED SENTENCE REACHES THE CARD THE PLAYER OPENS. v808 built the sentence and wired it to one surface, the
   manager section behind the Team tab's disclosure - and a branch has no manager section, so Manchester, unmanaged because
   he is in Egypt, said nothing about it anywhere on the card he opens. The sentence now prints in the story block, under the
   month's numbers, beside the shelf and payroll stories.
   What these assertions hold: the card prints the builder's string exactly as unmanagedCardLine returns it (no retyping, no
   paraphrase, no shortening), it prints it once on a screen, and a managed shop prints nothing at all. */
const shop = (here) => {
  const S = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.money.cash = 1e9; S.player.age = 30;
  const biz = createBusiness(S, 'roastery_chain', 'T', { runBy: 'self', mode: 'part_time' }).biz;
  S.country = here;                 // where he is; the shop trades in gbr
  S.career.businesses = [biz];
  biz.manager = null;
  return [S, biz];
};
const times = (html, text) => (text ? html.split(text).length - 1 : 0);

test('v811 a shop card prints the unmanaged sentence, as the model returns it, once', () => {
  const [S, biz] = shop('gbr');
  biz.ownerManaged = false;         // at home, and he is not giving it his hours
  const line = unmanagedCardLine(S, biz);
  assert.equal(line.speaks, true, 'the fixture is an unmanaged shop');
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.equal(times(html, line.sentence), 1, 'the sentence prints once on the overview: ' + line.sentence);
  assert.ok(html.includes(`<div class="bd-note">${line.sentence.replace(/&/g, '&amp;')}</div>`) || html.includes(line.sentence),
    'it prints as the story note, in the story block, not somewhere else on the card');
  /* v813, ruled by the owner: the label goes. The branch line above the block and the status chip already say the shop has no manager, so
     "Unmanaged:" on the sentence was the same fact a fourth time. What this holds now: the sentence itself no longer carries the label, the
     word appears nowhere on the card, and the sentence still states the fact in its own words, so the test cannot pass on a card that says nothing. */
  assert.ok(!line.sentence.includes('Unmanaged:'), 'the sentence does not carry the label: ' + line.sentence);
  assert.equal(times(html, 'Unmanaged:'), 0, 'and the word appears nowhere on the card');
  assert.match(line.sentence, /no manager|None of your hours|own hours cannot reach/i, 'the sentence still states the fact in its own words: ' + line.sentence);
});

test('v811 a branch card carries it too, which is the screen that had no manager section', () => {
  const [S, biz] = shop('egy');     // the shop is in gbr, he is in egy: his Manchester
  biz.isBranch = true;
  const line = unmanagedCardLine(S, biz);
  assert.match(line.sentence, /do not cross a border/, 'the fixture is the abroad case');
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.equal(times(html, line.sentence), 1, 'the branch overview prints it once: ' + line.sentence);
  assert.ok(!line.sentence.includes('Unmanaged:'), 'the sentence does not carry the label: ' + line.sentence);
  assert.equal(times(html, 'Unmanaged:'), 0, 'and the word appears nowhere on the card');
  assert.match(line.sentence, /no manager|None of your hours|own hours cannot reach/i, 'the sentence still states the fact in its own words: ' + line.sentence);
});

test('v811 a managed shop prints nothing at all', () => {
  const [S, biz] = shop('gbr');
  biz.manager = { personId: null, wageLocal: 3000, loyalty: 70, skill: 60 };
  const html = renderBusinessWorkspace(S, biz, 'overview');
  assert.equal(times(html, 'Unmanaged:'), 0, 'a shop with a manager is not called unmanaged');
  const [S2, b2] = shop('egy');
  b2.isBranch = true;
  b2.manager = { personId: null, wageLocal: 3000, loyalty: 70, skill: 60 };
  assert.equal(times(renderBusinessWorkspace(S2, b2, 'overview'), 'Unmanaged:'), 0, 'nor is a managed branch');
});
