import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

/* W123 — the Timeline's shelf of chapters: spines per LIFE_CHAPTERS, the
   current chapter open with its recorded pages, verbatim text only. */
const s = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970 });
ensureExtendedState(s);
s.year = 1980; s.player.age = 10;
recordJournal(s, 'You won the school reading prize.', 'milestone');
recordJournal(s, 'You broke your arm falling off a wall.', 'life');
const html1 = renderLifeTabHtml(s);
assert.ok(html1.includes('shelf-card'), 'shelf card on the Timeline');
assert.ok((html1.match(/shelf-spine/g) || []).length === 7, 'seven chapter spines');
assert.ok(html1.includes('Early Childhood') && html1.includes('Later Years'), 'first and last chapter named');
assert.ok(!/spine-future[^>]*>[^]*?page/.test(html1.split('shelf-row')[1].split('shelf-board')[0]), 'future spines carry no page count');

/* Childhood (no chapter transition yet): whole journal is the open book. */
assert.ok(html1.includes('You won the school reading prize.'), 'verbatim entry in the open book');
assert.ok(html1.includes('You broke your arm falling off a wall.'), 'second verbatim entry');

/* After a real chapter change, the open book starts at the begin line. */
s.year = 1990; s.player.age = 20;
renderLifeTabHtml(s); /* triggers noteChapterChange at the new chapter */
const html2 = renderLifeTabHtml(s);
const openBook = html2.split('shelf-open')[1].split('</div>\n    </div>\n  `')[0];
/* v676e (parent ruling, 5 Dec 2026): a chapter caught up on a render is a migration, not a moment, so its begin line is kept in
   the repair log and the shelf reads its boundary from there. Updated for that rule, not a fault fixed: the boundary still
   opens the book at the same place. */
assert.ok((s.repairLog || []).some(r => /^A new chapter begins:/.test(String(r.text))), 'begin line recorded, in the repair log');
assert.ok(!html2.includes('A new chapter begins:'), 'and his diary does not print it');
const openPart = html2.split('shelf-pages')[1].split('Life Journal')[0];
/* parent ruling, 5 Dec 2026: the book keeps the header and prints no page; the diary prints the begin line. */
assert.ok(!openPart.includes('A new chapter begins:'), 'the open book prints no page, the diary prints the begin line');
assert.ok(!openPart.includes('reading prize'), 'childhood entries stay on their own spine');

/* Spines are not buttons: no data-action inside the shelf row. */
const row = html2.split('shelf-row')[1].split('shelf-board')[0];
assert.ok(!row.includes('data-action'), 'spines have no fake affordance');

/* Game over: no shelf on the legacy screen. */
s.gameOver = { cause: 'old age' };
assert.ok(!renderLifeTabHtml(s).includes('shelf-card'), 'no shelf after the life ends');

console.log('ok w123 chapter shelf');

/* Legacy save without chapter lines: every recorded entry belongs to the
   chapter the player is in (played defect found in QA — the open book for
   Building a Life showed birth entries while the childhood spine said 0). */
const leg = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970 });
ensureExtendedState(leg);
leg.year = 2010; leg.player.age = 40;
recordJournal(leg, 'Born in Egypt in 1970 into a middle-class family.', 'milestone');
const legHtml = renderLifeTabHtml(leg);
const legRow = legHtml.split('shelf-row')[1].split('shelf-board')[0];
const m = /spine-current[\s\S]*?(\d+) page/.exec(legRow);
assert.ok(m && Number(m[1]) >= 1, 'current chapter carries the recorded pages');
for (const seg of legRow.split('shelf-spine').slice(1)) {
  if (seg.includes('spine-past')) assert.ok(!/\d+ page/.test(seg), 'past spines claim no count the record cannot prove');
}
/* P4c ruling: the open book does not reprint a page the diary prints below it, so the legacy entry is counted
   in the open book and read once, in the diary. */
const legOpen = legHtml.split('shelf-pages')[1].split('Life Journal')[0];
assert.ok(!legOpen.includes('Born in Egypt in 1970'), 'legacy entries are not reprinted in the open book');
assert.ok(/… and \d+ more page/.test(legOpen), 'the legacy chapter counts the pages it holds');
assert.ok(legHtml.split('Life Journal')[1].includes('Born in Egypt in 1970'), 'legacy entries read under the current chapter, in the diary');
console.log('ok w123 legacy fallback');
