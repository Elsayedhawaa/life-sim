// v676bj (play tester, May 1998 save): the Finance tab read "No past months are held yet. Each month is kept as it closes, so the
// first will appear after the next one." and then, directly under it, a full "MONTHLY HOUSEHOLD STATEMENT 5/1998". The empty state
// describes the held past; the slip under it is the live month. Read together they said the page had no statement on it. The line now
// says which statement the reader is looking at, and still says when the first held month arrives.
import assert from 'node:assert/strict';
import { gl, hs, openSave, closeScene } from './fixtures/v676o-his-save.mjs';
const views = await import('../src/ui/views.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+/g, ' ').trim();
const count = (html, re) => (html.match(re) || []).length;

/* his save: nothing held, and a live statement printed under the empty line */
{
  const S = openSave(); closeScene(S);
  assert.equal(hs.heldStatements(S).length, 0, 'fixture: nothing is held on his save');
  const html = views.renderStatementWithHistoryHtml(S, {});
  const text = plain(html);
  assert.equal(count(text, /No past months are held yet/g), 1, 'the empty state says so, once');
  assert.match(text, /The statement below is this month's, built as it closes/, 'and names the statement it sits above: ' + text.slice(0, 260));
  assert.ok(!/the first will appear after the next one\./.test(text), 'it no longer reads as "there is no statement here"');
  assert.match(text, /MONTHLY HOUSEHOLD STATEMENT 5\/1998/, 'the live statement is still printed under it');
  assert.ok(text.indexOf('The statement below is this month') < text.indexOf('MONTHLY HOUSEHOLD STATEMENT'), 'the line comes before the slip it explains');
}

/* one closed month: the held line replaces the empty state, and no empty state is left on the page */
{
  const S = openSave(); closeScene(S);
  gl.advanceSingleTurn(S); closeScene(S);
  assert.equal(hs.heldStatements(S).length, 1, 'fixture: the month just closed is held');
  const text = plain(views.renderStatementWithHistoryHtml(S, {}));
  assert.ok(!/No past months are held yet/.test(text), 'no empty state on a page that holds a month');
  assert.match(text, /Held: 6\/1998 \(1 month\)\./, 'and the held months are named: ' + text.slice(0, 220));
}
console.log('v676bj: the empty state names the live statement it sits above');
