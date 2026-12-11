// Where part-time and full-time settle the same month, the card says so in
// one plain sentence and does not offer part-time as a way to run it.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAllBusinessVentures } from '../src/systems/businessEngine.js';
import { renderLaunchScreen, launchPreviewMonth } from '../src/ui/businessScreens.js';

const SENTENCE = 'Part-time settles the same as full-time here, so there is nothing to choose.';
function life() {
  const S = createNewLifeState({ country: 'egy', seed: 4 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.money.cash = 1e9; S.player.age = 35;
  return S;
}
const row = (S, id) => listAllBusinessVentures(S).find(v => v.id === id);
const card = (S, id) => renderLaunchScreen(S, row(S, id), {});
const ptButtons = (html) => (html.match(/data-action="launch-business"[^>]*data-mode="part_time"/g) || []).length;
const ftButtons = (html) => (html.match(/data-action="launch-business"[^>]*data-mode="full_time"/g) || []).length;

// The two layouts that settle the same today: one sentence, no part-time way.
for (const id of ['retail_shop', 'bookstore']) {
  const S = life();
  const ft = launchPreviewMonth(S, id, null, { mode: 'full_time', runBy: 'self' });
  const pt = launchPreviewMonth(S, id, null, { mode: 'part_time', runBy: 'self' });
  assert.ok(ft && pt && ft.pl && pt.pl, `${id} quotes both ways`);
  assert.equal(Math.round(ft.pl.net), Math.round(pt.pl.net), `${id} settles the same both ways`);
  const html = card(S, id);
  assert.equal(html.split(SENTENCE).length - 1, 1, `${id} prints the sentence once`);
  assert.equal(ptButtons(html), 0, `${id} does not offer the part-time way`);
  assert.ok(ftButtons(html) >= 1, `${id} still offers full-time`);
}

// A layout where the two really differ keeps a real choice and no sentence.
{
  const S = life();
  const ft = launchPreviewMonth(S, 'cafe', null, { mode: 'full_time', runBy: 'self' });
  const pt = launchPreviewMonth(S, 'cafe', null, { mode: 'part_time', runBy: 'self' });
  assert.notEqual(Math.round(ft.pl.net), Math.round(pt.pl.net), 'the cafe settles differently both ways');
  const html = card(S, 'cafe');
  assert.ok(!html.includes(SENTENCE), 'no sentence where the choice is real');
  assert.equal(ptButtons(html), 1, 'the part-time way is still offered');
}

console.log('PASS part-time-settles-the-same-says-so');
