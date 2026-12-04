import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* W124 — The Last Page: the legacy screen as the book's closing page. */
const s = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1950, gender: 'm' });
ensureExtendedState(s);
s.year = 2024; s.player.age = 74; s.player.alive = false; s.player.deathCause = 'a quiet heart failure';
s.journal = [];
recordJournal(s, 'Born in Egypt in 1950 into a middle-class family.', 'milestone');
for (let i = 1; i <= 8; i++) recordJournal(s, `Recorded milestone number ${i} of the life.`, 'milestone');
recordJournal(s, 'You watched the sun go down from the balcony, content.', 'life');
s.gameOver = { cause: 'a quiet heart failure' };
const html = renderLifeTabHtml(s);

assert.ok(html.includes('last-page'), 'last-page class');
assert.ok(html.includes('THE LAST PAGE · GENERATION 1'), 'kicker closes the book');
assert.ok(!html.includes('END OF A CHAPTER'), 'old kicker gone');
assert.ok(html.includes(`${s.player.birthYear} – 2024 (Age 74)`), 'lifespan line');
/* v636 prints the cause as a phrase: "Passed away of <cause> in <country>." This line asserted the old bare form
   ("Passed away a quiet heart failure"), which the page no longer prints; the expectation moves to the page. */
assert.ok(html.includes('Passed away of a quiet heart failure in Egypt.'), 'verbatim death line');
assert.ok(html.includes('Born in Egypt in 1950 into a middle-class family.'), 'first recorded line opens the closing lines');
assert.ok(html.includes('You watched the sun go down from the balcony, content.'), 'final recorded line closes them');
assert.ok(html.includes('The closing lines'), 'closing lines block');
assert.ok(html.includes('lp-colophon'), 'colophon block');
assert.ok(html.includes('Final Estate:') && html.includes('Legacy Score:'), 'colophon carries the estate block');
/* bcf5a159 took the blanket disclaimer off this page on purpose and put the rule the page actually divided by in its
   place: the shares, not a note about what the model leaves out. This asserted a string the page no longer prints. */
assert.ok(html.includes('The shares are Sharia Al-Fara'), 'the page states the rule it divided by');
assert.ok(!html.includes('not real-world legal or tax guidance'), 'the developer disclaimer stays off the last page');
assert.ok(html.includes('The shelf continues — choose who carries the story:') || html.includes('No surviving children to carry on this dynasty directly.'), 'heir section');
assert.ok(html.includes('data-action="open-new-life"'), 'new-life action unchanged');
assert.ok(!html.includes('shelf-card'), 'no shelf on the last page');

/* Even stride across the milestones: first and last milestones both appear. */
assert.ok(html.includes('Recorded milestone number 1 of the life.'), 'earliest milestone in the stride');
assert.ok(html.includes('Recorded milestone number 8 of the life.'), 'latest milestone in the stride');

/* With a living child, the heir button and its action are unchanged. */
const s2 = createNewLifeState({ seed: 4, country: 'egy', birthYear: 1950, gender: 'f' });
ensureExtendedState(s2);
s2.year = 2024; s2.player.age = 74; s2.player.alive = false; s2.player.deathCause = 'old age';
const kid = Object.values(s2.people).find(p => p.role === 'child');
if (kid) {
  s2.gameOver = { cause: 'old age' };
  const h2 = renderLifeTabHtml(s2);
  assert.ok(h2.includes(`data-action="continue-as-child" data-id="${kid.id}"`), 'heir action unchanged');
  assert.ok(h2.includes('The shelf continues'), 'heir intro');
  /* a cause that already carries its preposition is not given a second one */
  assert.ok(h2.includes('Passed away of old age in Egypt.'), 'one preposition, not two');
  assert.ok(!h2.includes('Passed away of of'), 'no doubled preposition');
}
console.log('ok w124 last page');
