import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { skipReceiptText, renderBottomDockHtml } from '../src/ui/views.js';
import { buildTurnResult, renderTurnResultCardHtml, snapshotTurn } from '../src/ui/turnResult.js';

/* W364 — the skip receipt + the foot of the paper.
   The receipt prints three recorded facts and nothing else: how far the clock
   moved (in the unit the run actually used), why it stopped, and a pacing
   change. These tests pin the wording and the honesty rules:
   - no receipt when nothing moved,
   - "year" for a childhood run, "month" for a monthly one,
   - the stop reason comes from the run, never from a guess,
   - the pacing chip only when pacing actually changed. */

{
  assert.equal(skipReceiptText(null), null, 'no receipt without a run');
  assert.equal(skipReceiptText({ unit: 'month', span: 0, stop: 'cap' }), null, 'no receipt when nothing moved');
}

{
  const t = skipReceiptText({ unit: 'month', span: 1, stop: 'scene', pacingBefore: 'monthly', pacingAfter: 'monthly' });
  assert.equal(t.span, 'Skipped 1 month', 'singular month');
  assert.equal(t.stop, 'stopped at a decision');
  assert.equal(t.pacing, '', 'no pacing chip when pacing did not change');
}

{
  const t = skipReceiptText({ unit: 'month', span: 3, stop: 'cap', pacingBefore: 'monthly', pacingAfter: 'monthly' });
  assert.equal(t.span, 'Skipped 3 months');
  assert.equal(t.stop, 'no decision came up');
}

{
  const t = skipReceiptText({ unit: 'year', span: 1, stop: 'child', pacingBefore: 'monthly', pacingAfter: 'yearly' });
  assert.equal(t.span, 'Skipped 1 year', 'a childhood step is a year, not a month');
  assert.equal(t.stop, 'childhood runs a year per step');
  assert.equal(t.pacing, 'Pacing now yearly', 'the chip appears only on a real change');
}

{
  const t = skipReceiptText({ unit: 'month', span: 12, stop: 'gameover', pacingBefore: 'monthly', pacingAfter: 'monthly' });
  assert.equal(t.stop, 'the life ended');
}

/* The dock only renders the strip when the handler left a receipt behind. */
const mk = () => {
  const s = createNewLifeState({ seed: 44, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40; s.pacing = 'monthly';
  return s;
};

{
  const s = mk();
  const plain = renderBottomDockHtml(s, 'life', null);
  assert.ok(!/skip-receipt/.test(plain), 'no strip without a receipt');
  const withReceipt = renderBottomDockHtml(s, 'life', { skipReceipt: { unit: 'month', span: 2, stop: 'scene', pacingBefore: 'monthly', pacingAfter: 'monthly' } });
  assert.match(withReceipt, /class="skip-receipt"/);
  assert.match(withReceipt, /Skipped 2 months/);
  assert.match(withReceipt, /stopped at a decision/);
  assert.match(withReceipt, /data-action="fast-forward-year"|data-action="advance-one"/, 'the dock buttons still render');
}

/* The foot of the paper: a dismiss control at the bottom of the card, and the
   label follows the record (a waiting decision is named as one). */
{
  const s = mk();
  const before = snapshotTurn(s);
  s.year = 2030; s.month = 5;
  const r = buildTurnResult(s, before, 'fastforward', 1);
  const ui = { turnResult: r };
  const html = renderTurnResultCardHtml(s, ui);
  assert.match(html, /class="gz-foot"/, 'the card has a foot');
  assert.match(html, /class="btn gz-foot-btn" data-action="dismiss-turn-result"/, 'the foot runs the same dismiss action as the x');
  assert.match(html, /Continue/, 'plain continue when nothing is waiting');

  const s2 = mk();
  const before2 = snapshotTurn(s2);
  s2.year = 2030; s2.month = 5;
  s2.activeScene = { id: 'sc1', title: 'A test scene', choices: [] };
  const r2 = buildTurnResult(s2, before2, 'fastforward', 1);
  const html2 = renderTurnResultCardHtml(s2, { turnResult: r2 });
  assert.match(html2, /Go to the decision/, 'a waiting decision is named on the button');
}

/* A childhood skip is a YEAR: the kicker must not claim months. */
{
  const s = mk();
  s.player.age = 12; s.year = 2002; s.month = 9; s.pacing = 'yearly';
  const before = snapshotTurn(s);
  s.year = 2003;
  const r = buildTurnResult(s, before, 'fastforward', 1);
  assert.match(r.title, /1 year later/, `childhood skip reads as a year: ${r.title}`);
  assert.ok(!/1 month later/.test(r.title), 'never "1 month later" for a childhood skip');
}

console.log('w364 skip receipt: ok');
