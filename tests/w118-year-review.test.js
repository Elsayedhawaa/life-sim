import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderYearReviewHtml } from '../src/ui/views.js';

/* W118 — year-in-review card: recorded highlights + honest money line. */

const S = createNewLifeState({ seed: 99, country: 'egy', birthYear: 1990, familyTier: 'middle', gender: 'm' });
ensureExtendedState(S);
S.year = 2001; S.player.age = 11;
recordJournal(S, 'A filler line from another year entirely.', 'life');
S.year = 2010; S.player.age = 20;
recordJournal(S, 'Passed your secondary exams with 81%.', 'milestone');
recordJournal(S, 'Started university in Cairo.', 'career');
recordJournal(S, 'Your grandfather Hajj Mahmoud died at 81.', 'relationship');
S.year = 2011; S.player.age = 21;
S.financeHistory = [ { year: 2010, age: 20, netWorth: 12000, currency: 'EGP' }, { year: 2011, age: 21, netWorth: 19500, currency: 'EGP' } ];

const card = renderYearReviewHtml(S, 2010);
assert.ok(card.includes('2010 — A Year of Your Life'), 'kicker names the ended year');
assert.ok(card.includes('Age 20'), 'age at the ended year');
assert.ok(card.includes('Passed your secondary exams with 81%.'), 'milestone highlight first');
assert.ok(card.includes('Started university in Cairo.'), 'second highlight');
assert.ok(card.includes('Your grandfather Hajj Mahmoud died at 81.'), 'third highlight');
assert.ok(!card.includes('filler line'), 'other years excluded');
assert.ok(card.includes('Net worth grew'), 'money delta line');
assert.ok(!card.includes('undefined') && !card.includes('NaN'), 'no undefined/NaN');
assert.ok(card.includes('data-action="close-year-review"'), 'dismiss action');
assert.ok(card.includes('Continue into 2011'), 'continue label');

/* Highlights cap at 3 and prefer milestones; empty year is honest. */
recordJournal(S, 'Milestone two.', 'milestone'); recordJournal(S, 'Milestone three.', 'milestone'); recordJournal(S, 'Milestone four.', 'milestone');
S.year = 2011;
const card2 = renderYearReviewHtml(S, 2010);
assert.ok((card2.match(/year-review-line/g) || []).length === 3, 'capped at 3 highlights');
const S2 = createNewLifeState({ seed: 100, country: 'egy', birthYear: 1990 });
ensureExtendedState(S2);
S2.journal = [];
const quiet = renderYearReviewHtml(S2, S2.year - 1);
assert.ok(quiet.includes('A quiet year'), 'honest empty year');
assert.ok(!quiet.includes('Net worth'), 'no money line without snapshots');

console.log('Passed W118 year-in-review checks.');
