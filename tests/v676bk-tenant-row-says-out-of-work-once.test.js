// v676bk (play tester, May 1998 save): the People > Your tenants row for Sophie Turner read "out of work, was a Driver at NHS
// Guy's & St Thomas'. Rents New Town Georgian Terrace, 56 months, out of work, 6 late payments." - out of work twice in one
// sentence, because the job line and the standing line each said it. The job line carries the job; the standing carries the money.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
const { renderPeopleTabHtml } = await import('../src/ui/views.js');
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+/g, ' ').trim();
const rowOf = (text, name, next) => text.slice(text.indexOf(name), text.indexOf(next));

const S = openSave(); closeScene(S);
const text = plain(renderPeopleTabHtml(S, {}));

/* the jobless tenant: said once, with the job named as what it was, and the money still on the row */
const sophie = rowOf(text, 'Sophie Turner', 'Luke Walker');
assert.equal((sophie.match(/out of work/g) || []).length, 1, 'out of work is said once in the row: ' + sophie);
assert.match(sophie, /out of work, was a Driver at NHS Guy's & St Thomas'\./, 'and the job is still named as what it was');
/* v676co - the larger total now names the deposit inside it, so the standing carries the balance, the deposit share and the count */
/* v676dp-recut - one fact an assertion, and none of them cares how two property names are joined. This used to be a single
   regex with [^,]* spanning the join, which pinned the em dash between the two property names: v676dl turned that em dash into
   a comma, the right fix for player text, and the row went red while every fact it asserts was still on it. Split, the test
   fails if a fact goes missing and does not care what separates two names. */
assert.match(sophie, /Rents New Town Georgian Terrace/, 'the standing names the property they rent: ' + sophie);
assert.match(sophie, /56 months/, 'the standing carries how long they have rented: ' + sophie);
assert.match(sophie, /owes 536,702 EGP/, 'the standing carries the balance: ' + sophie);
assert.match(sophie, /with the 4,308 EGP deposit you hold against it/, 'the standing carries the deposit share: ' + sophie);
assert.match(sophie, /which would leave 532,394 EGP if they went/, 'the standing carries what a departure would leave: ' + sophie);
assert.match(sophie, /6 late payments\./, 'the standing carries the count of late payments: ' + sophie);
assert.ok(!/56 months, out of work/.test(sophie), 'and no longer repeats the job in the standing');

/* a tenant with a job: unchanged */
const luke = rowOf(text, 'Luke Walker', 'Karim Soliman');
assert.match(luke, /Chef at Sky Customer Group, 1,461 GBP\/mo\. Rents Notting Hill Garden Flat, 41 months, 5 late payments, paid up\./, 'the employed row reads as it did: ' + luke);

/* a jobless tenant who owes nothing is not called "pays on time" for a job he has not got, and not "out of work" twice either */
{
  const T = openSave(); closeScene(T);
  const t = T.housing.properties[0].landlord.tenant;
  t.arrearsLocal = 0; t.lateMonths = 0;
  const row = rowOf(plain(renderPeopleTabHtml(T, {})), 'Sophie Turner', 'Luke Walker');
  assert.equal((row.match(/out of work/g) || []).length, 1, 'still said once: ' + row);
  assert.match(row, /56 months, pays on time\./, 'and the standing is about the payments: ' + row);
}
console.log('v676bk: the tenant row says out of work once');
