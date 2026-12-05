// v675 (parent ruling, 5 Dec 2026): a page belongs to the chapter it was lived in, not to the line above it in the journal.
// A tester played May to August 1998 and read the Timeline: the diary held 27 entries from May on and the book counted 17,
// short by the same ten every month, because ten entries were written before the chapter's begin line and dated inside it.
// The spine, the book and the diary now come from one walk that buckets each page by its own date.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

const text = html => html.replace(/<[^>]+>/g, '\n').split('\n').map(s => s.trim()).filter(Boolean).join('\n');
const shelf = html => text(html.slice(html.indexOf('shelf-open'), html.indexOf('dj-book') > 0 ? html.indexOf('dj-book') : undefined));
const spine = html => text(html.split('shelf-row')[1].split('shelf-board')[0]);
const num = s => Number((s.match(/… and (\d+) more page/) || [])[1] || NaN);

const s = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1970 });
ensureExtendedState(s);
s.year = 1980; s.month = 3; s.player.age = 10;
recordJournal(s, 'You started school.', 'milestone');
renderLifeTabHtml(s); /* the chapter is seen; nothing is written yet */
s.year = 1998; s.month = 5; s.player.age = 28;
for (let i = 1; i <= 10; i++) recordJournal(s, `May page ${i}.`, 'life'); /* written before the chapter line, dated inside it */
renderLifeTabHtml(s); /* the chapter change writes the begin line now, dated May 1998 */
for (let i = 1; i <= 6; i++) { s.month = 6; recordJournal(s, `June page ${i}.`, 'life'); }
const html = renderLifeTabHtml(s);
const book = num(shelf(html));
const fromSpine = Number((spine(html).match(/(\d+) pages?/) || [])[1] || NaN);
/* v676e (parent ruling, 5 Dec 2026): a chapter caught up on a render is a migration, so its begin line lives in the repair log and
   is not a page of the diary. The old 17 was the ten May pages, the six June pages AND that begin line; the count is now the pages
   the diary actually prints. The guarantee asserted here is that the book, the spine and the diary agree, not a fixed number: the
   expectation is counted from the diary below, so a page that falls off the shelf fails this test either way. */
const diaryHtml = html.slice(html.indexOf('dj-book') > 0 ? html.indexOf('dj-book') : 0);
const diaryPages = (diaryHtml.match(/(?:May|June) page \d+\./g) || []).length;
assert.equal(diaryPages, 16, 'the diary prints the ten May pages and the six June pages');
assert.equal(book, diaryPages, 'the book counts exactly the pages the diary prints: ' + shelf(html).slice(0, 300));
assert.equal(fromSpine, book, 'the spine prints the same count as the book');
assert.ok(html.includes('May page 10.') && html.includes('June page 6.'), 'the pages are in the record below');
assert.ok(!html.includes('A new chapter begins'), 'the migration line is not a page and the diary does not print it');
assert.ok((s.repairLog || []).some(r => /chapter-migration/.test(r.key)), 'the chapter boundary is kept in the repair log');
console.log('v675 shelf counts by date, not by write order: ok');
