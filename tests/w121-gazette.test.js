import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { snapshotTurn, buildTurnResult, renderTurnResultCardHtml } from '../src/ui/turnResult.js';

/* W121 — The Gazette: the turn card renders as a newspaper front page.
   Masthead carries recorded dateline only; oldest new journal line is the
   headline; cash block becomes The Markets. */
const s = createNewLifeState({ seed: 9, country: 'egy' });
ensureExtendedState(s);
s.player.age = 26; s.year = 1990; s.month = 3; s.pacing = 'monthly'; s.city = 'Alexandria';
const before = snapshotTurn(s);
s.journal.unshift(
  { id: 'j3', year: 1990, month: 3, text: 'You were promoted to senior clerk at the port authority.' },
  { id: 'j2', year: 1990, month: 3, text: 'You bought a second-hand bicycle.' },
  { id: 'j1', year: 1990, month: 3, text: 'You passed your driving test.' }
);
s.money.cash += 1200;
const result = buildTurnResult(s, before, 'month');
const html = renderTurnResultCardHtml(s, { turnResult: result });

/* Masthead: invented generic name, recorded dateline, no weekday. */
assert.ok(html.includes('gz-name">The Gazette<'), 'masthead name');
assert.ok(html.includes('Alexandria, Egypt'), 'dateline city + country');
assert.ok(html.includes('March 1990'), 'issue date');
assert.ok(!/Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/.test(html.split('gz-topline')[1].split('</div>')[0]), 'no weekday in dateline');
assert.ok(html.includes('gz-kicker'), 'kicker carries the old title line');

/* Oldest journal line is the headline; the rest are briefs. */
assert.ok(html.includes('gz-headline">You passed your driving test.'), 'oldest line headlines');
const briefs = html.split('gz-briefs')[1] || '';
assert.ok(briefs.includes('You bought a second-hand bicycle.'), 'second line is a brief');
assert.ok(briefs.includes('promoted to senior clerk'), 'third line is a brief');

/* Money block is The Markets; cash-on-hand lives inside it. */
assert.ok(html.includes('gz-box-label">The Markets<'), 'markets label');
const markets = html.split('gz-markets')[1].split('gz-box-label')[1];
assert.ok(markets.includes('Cash on hand:'), 'cash on hand inside markets');
assert.ok(html.includes('Cash change'), 'cash change shown');

/* Quiet turn: no headline, no briefs, quiet note remains. */
const s2 = createNewLifeState({ seed: 4, country: 'egy' });
ensureExtendedState(s2);
s2.player.age = 10; s2.year = 1975; s2.pacing = 'yearly';
const b2 = snapshotTurn(s2);
const r2 = buildTurnResult(s2, b2, 'year');
const h2 = renderTurnResultCardHtml(s2, { turnResult: r2 });
assert.ok(!h2.includes('gz-headline'), 'quiet turn has no headline');
assert.ok(h2.includes('A quiet one. Nothing changed.'), 'quiet note');
assert.ok(h2.includes('The Year 1975'), 'yearly issue date');

/* Journal text stays verbatim through countryLevelNarrative (no invented copy). */
assert.ok(html.includes('You passed your driving test.'), 'verbatim journal line');

console.log('ok w121 gazette');
