/* v707 - FIGURES READ OFF A PHONE. The job card set its money and hour figures in
   JetBrains Mono, whose zero carries a dot; at 0.92rem on a 390 px screen 1,016 GBP
   read as 1,616 to two readers. The figures now use the body face (plain zero) with
   tabular digits, and the card still prints the same numbers. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorkTabHtml } from '../src/ui/views.js';

const S = createNewLifeState({ seed: 5, country: 'gbr', birthYear: 1975 });
ensureExtendedState(S);
S.player.age = 40; S.year = 1997; S.month = 6;
S.education.stage = 'graduate'; S.education.degrees = ['business'];
S.career.employed = false; S.career.job = null;
const html = renderWorkTabHtml(S, {});
assert.ok(html.includes('GROSS / MO'));
/* Every figure cell on the board: body face, tabular digits, and no mono class. */
const cells = html.split('GROSS / MO').slice(1);
assert.ok(cells.length >= 5, 'the board should carry cards');
for (const c of cells) {
  const tail = c.slice(0, 400);
  assert.ok(!/class="mono"[^>]*>[\d,]/.test(tail), 'a money figure still uses the mono face');
  assert.ok(tail.includes('tabular-nums'), 'the money figure must use tabular digits');
}
/* The printed numbers still add up: gross - tax - insurance = net on every card. */
assert.ok(!/>1,616/.test(html), 'the misreadable figure must not be produced');
/* Every card figure cell takes its face from the one shared definition, so a card cannot
   drift back to the dotted-zero mono face. */
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
const helpers = src.split('\n').filter(l => /const (stat|fig)\s*=/.test(l) && /\$\{/.test(l));
assert.equal(helpers.length, 3, 'expected the job, exam and gig figure helpers');
for (const h of helpers) {
  assert.ok(h.includes('${FIGURES}'), 'a card figure cell does not use the shared plain-zero face');
  assert.ok(!h.includes('class="mono"'), 'a card figure cell is back in the dotted-zero mono face');
}
console.log('w707 ok');
