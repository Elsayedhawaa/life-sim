/* P4c — the Timeline's open book ("Now reading") printed the chapter's first six pages, which are also the diary's
   pages: one recorded page read twice on one screen, and the six never moved, so a chapter opened in June 1998 still
   showed June's lines and June's takings in August. A play tester counted the same sentence three times on one
   screen. The open book says where the chapter stands — its begin line and how many pages it holds — and the diary
   below is the only place a page is printed. One fact, once per screen. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderLifeTabHtml } from '../src/ui/views.js';

const text = html => html.replace(/<[^>]+>/g, '\n').split('\n').map(s => s.trim()).filter(Boolean).join('\n');
const openBook = html => text(html.split('shelf-pages')[1].split('Life Journal')[0]);
const diary = html => text(html.split('Life Journal')[1] || '');

const s = createNewLifeState({ seed: 9, country: 'egy', birthYear: 1970 });
ensureExtendedState(s);
s.year = 1980; s.player.age = 10;
recordJournal(s, 'You won the school reading prize.', 'milestone');
renderLifeTabHtml(s); /* first look at the Timeline: the chapter is seen, nothing is written */
s.year = 1990; s.player.age = 20;
renderLifeTabHtml(s); /* the chapter changed, so noteChapterChange writes the begin line */
/* v676e (parent ruling, 5 Dec 2026): a chapter caught up on a render is a migration, so its begin line lives in the repair log.
   Updated for that rule, not a fault fixed; the shelf reads the boundary from there. */
const begin = (s.repairLog || []).find(j => /^A new chapter begins:/.test(String(j.text)));
assert.ok(begin, 'a begin line is recorded for the chapter');
const pages = [];
for (let i = 1; i <= 8; i++) { const t = `Page number ${i} of this chapter.`; pages.push(t); recordJournal(s, t, 'life'); }

const html = renderLifeTabHtml(s);
const open = openBook(html);
/* parent ruling, 5 Dec 2026: the book keeps the header and drops the begin line's sentence, which the diary prints as its
   own dated entry. Test updated for that ruling, not a fault fixed. */
assert.ok(!open.includes('A new chapter begins:'), 'the open book does not reprint the begin line');
/* v676i (parent ruling, 5 Dec 2026): the card keeps "Cairo, 1998. You are 27." and drops the meta line under it, which said the
   year and the age a second time and disagreed about the age. Test updated for that ruling, not a fault fixed. */
assert.ok(html.includes('shelf-open-meaning'), 'the book keeps the line that says where and when');
assert.ok(!html.includes('shelf-open-when'), 'and no second header line under it');
assert.ok(html.includes('shelf-open-title'), 'and the chapter it is reading');
for (const p of pages) assert.ok(!open.includes(p), 'no page is reprinted in the open book: ' + p);
/* v676e (parent ruling, 5 Dec 2026): a chapter caught up on a render is a migration, not a page of his life, so the count is the
   eight recorded pages and the begin line is not one of them. Updated for that rule, not a fault fixed: the count still matches
   what the diary prints, and the header still dates the chapter from the begin line. */
assert.ok(open.includes('… and 8 more pages in the record below.'), 'the open book counts the pages of the chapter, the migration line is not one: ' + open.slice(0, 300));
for (const p of pages) assert.equal(diary(html).split(p).length - 1, 1, 'each page prints once, in the diary: ' + p);
assert.ok(diary(html).includes(pages[7]), 'the newest page is still in the record below');

/* A save that predates chapter lines holds no begin line: the open book counts the pages and prints none of them,
   and it does not claim the chapter has just opened. */
const leg = createNewLifeState({ seed: 5, country: 'egy', birthYear: 1970 });
ensureExtendedState(leg);
leg.year = 2010; leg.player.age = 40;
recordJournal(leg, 'Born in Egypt in 1970 into a middle-class family.', 'milestone');
const legHtml = renderLifeTabHtml(leg);
const legOpen = openBook(legHtml);
assert.ok(!legOpen.includes('Born in Egypt in 1970'), 'a legacy page is not reprinted in the open book');
assert.ok(/… and \d+ more page/.test(legOpen), 'the legacy chapter still counts its pages: ' + legOpen.slice(0, 200));
assert.ok(!/has just opened/.test(legOpen), 'a chapter with pages does not claim to have just opened');
assert.ok(diary(legHtml).includes('Born in Egypt in 1970'), 'the legacy page is read in the diary');
console.log('ok p4c shelf shows where the chapter stands');
