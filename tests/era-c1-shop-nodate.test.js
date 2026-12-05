/* era-c1 0054: a row with no date says so, instead of carrying a sentinel that pretends to be a year.
   0053 put 54 rows at yearFrom 3000 to keep them off every shelf. That worked on screen but 3000 is a fake year, and
   any card or filter that printed yearFrom would print "from 3000". Now those rows carry yearFrom null and noDate
   true with a reason, and shopAvailableIn is the one place that decides shelf membership:
     timeless  -> on every shelf, and it never reads as a launch;
     noDate    -> on no shelf, in no year;
     dated     -> from yearFrom to yearTo.
   The guards at the bottom are the point of this file: no row may carry a year later than the current year, and no
   row may carry a non-numeric yearFrom without the flag. That is what stops a future sentinel coming back. */
import assert from 'node:assert/strict';
import { SHOP_MEGA_CATALOG as C, shopAvailableIn, shopLaunchedIn } from '../src/data/megaCarsAndShop.js';

const CURRENT_YEAR = 2026;

/* no fake future year anywhere in the catalogue */
const future = C.filter((i) => typeof i.yearFrom === 'number' && i.yearFrom > CURRENT_YEAR);
assert.equal(future.length, 0, 'no row carries a year later than ' + CURRENT_YEAR + ': ' + future.slice(0, 3).map((i) => i.id + '@' + i.yearFrom).join(', '));
/* no non-numeric year without the flag */
const unflagged = C.filter((i) => typeof i.yearFrom !== 'number' && i.noDate !== true && i.timeless !== true);
assert.equal(unflagged.length, 0, 'every row without a numeric year carries noDate or timeless: ' + unflagged.slice(0, 3).map((i) => i.id).join(', '));

const noDate = C.filter((i) => i.noDate === true);
/* era-c1 0056 added four furniture rows that carry no date by design (Shoulah's two, whose maker publishes no line
   years, and the two house-brand rows), so the count moved from 54 to 58. The 18 and 36 below are the 0053 rows and
   must not move; the four new ones are outside both buckets and say so in their own reason strings. */
assert.equal(noDate.length, 58, 'rows with no defensible date: ' + noDate.length);
for (const i of noDate) {
  assert.equal(i.yearFrom, null, i.id + ' carries a null yearFrom, not a sentinel');
  assert.equal(typeof i.noDateReason, 'string', i.id + ' says why it has no date');
  for (const y of [1970, 1997, 2026]) assert.equal(shopAvailableIn(i, y), false, i.id + ' is on no shelf in ' + y);
}
/* the two reasons are distinguishable so the sourcing job can find the ones that could come back */
const permanent = noDate.filter((i) => i.noDateReason === 'sold before 1997, and the year it started is not recorded');
const awaiting = noDate.filter((i) => i.noDateReason === 'not sold in 1997, and the year it reached shops is not recorded');
assert.equal(permanent.length, 18, 'rows with no recorded start year: ' + permanent.length);
assert.equal(awaiting.length, 36, 'rows that exist but not in 1997: ' + awaiting.length);

/* a timeless row is on every shelf and never reads as new */
const timeless = C.filter((i) => i.timeless === true);
assert.ok(timeless.length > 0);
for (const y of [1970, 1997, 2026]) assert.ok(timeless.every((i) => shopAvailableIn(i, y)), 'a timeless row is on the ' + y + ' shelf');
assert.equal(timeless.filter((i) => shopLaunchedIn(i, 1997)).length, 0, 'a timeless row never reads as new');

/* a dated row runs from its own year */
const dated = C.find((i) => typeof i.yearFrom === 'number' && i.yearFrom > 1960 && !i.timeless && i.yearFrom < 2000);
assert.ok(dated, 'a dated row exists');
assert.equal(shopAvailableIn(dated, dated.yearFrom), true, dated.id + ' is on the shelf in its own year');
assert.equal(shopAvailableIn(dated, dated.yearFrom - 1), false, dated.id + ' is not on the shelf the year before');
assert.equal(shopAvailableIn(dated, dated.yearTo + 1), false, dated.id + ' is not on the shelf after its last year');

/* the shelves the shop actually shows */
assert.equal(C.filter((i) => shopAvailableIn(i, 1997)).length, 486, '1997 shelf size');
/* 905 rather than 902: the three dated furniture rows added in era-c1 0056 (Kilim sofa and bedroom, Hisar rug) are on
   the 2026 shelf. The 1997 shelf is untouched, which is the point of the gate. */
assert.equal(C.filter((i) => shopAvailableIn(i, 2026)).length, 905, '2026 shelf size');
console.log('shop noDate ok');
