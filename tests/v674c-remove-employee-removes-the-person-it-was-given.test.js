/* v674c - A REMOVAL REMOVES THE PERSON IT WAS GIVEN, OR NOBODY.

   removeEmployee (src/data/eventsBusiness.js) took the employee record and asked
   biz.staff.indexOf(emp), which is an identity test. An id string, or a copy of the record,
   answered -1, Math.max(0, -1) made it 0, and the first employee on the roster was spliced
   out instead: the wrong person gone, no error, nothing said. All four callers today pass
   keyEmployee(biz), a real element, so this was never a live fault - but it fails by deleting
   someone, so it is worth pinning. Identity first, then the id, then nobody. */
import assert from 'node:assert/strict';
/* the event data modules and the engine import each other, so the engine is loaded first and the
   cycle settles in the order the game loads it in */
import '../src/systems/eventEngine.js';
import { removeEmployee } from '../src/data/eventsBusiness.js';

const roster = () => ({
  name: 'Hawaa Specialty',
  staff: [
    { id: 'emp_1', name: 'Clara Ward', role: 'waiter', wageLocal: 760, skill: 40 },
    { id: 'emp_2', name: 'Yasser Fawzy', role: 'chef', wageLocal: 900, skill: 70 },
    { id: 'emp_3', name: 'Hassan Badawy', role: 'manager', wageLocal: 940, skill: 80 },
  ],
  employees: 3,
});

/* 1. the real record still leaves, exactly as before */
{
  const biz = roster();
  const gone = removeEmployee(biz, biz.staff[1]);
  assert.equal(gone && gone.id, 'emp_2', 'the record handed over is the one removed');
  assert.deepEqual(biz.staff.map(e => e.id), ['emp_1', 'emp_3'], 'and only that one');
}

/* 2. an id string names the person, and the first employee is not touched */
{
  const biz = roster();
  const gone = removeEmployee(biz, 'emp_2');
  assert.equal(gone && gone.id, 'emp_2', 'v674c: an id string finds the person it names');
  assert.deepEqual(biz.staff.map(e => e.id), ['emp_1', 'emp_3'], 'v674c: and does not fall through to index 0');
}

/* 3. a copy of the record names the person by id */
{
  const biz = roster();
  const copy = { ...biz.staff[1] };
  assert.notEqual(copy, biz.staff[1], 'the copy is a different object, which is the whole point');
  const gone = removeEmployee(biz, copy);
  assert.equal(gone && gone.id, 'emp_2', 'v674c: a copy of the record still finds the person');
  assert.deepEqual(biz.staff.map(e => e.id), ['emp_1', 'emp_3'], 'v674c: and the waiter at index 0 stays');
}

/* 4. a record that is not on this roster removes nobody, rather than the first employee */
{
  const biz = roster();
  const gone = removeEmployee(biz, { id: 'emp_99', name: 'Someone Else', role: 'waiter' });
  assert.equal(gone, null, 'v674c: nobody was removed, and the function says so');
  assert.deepEqual(biz.staff.map(e => e.id), ['emp_1', 'emp_2', 'emp_3'], 'v674c: the roster is untouched');
}

/* 5. the old headcount path is unchanged: no staff array, one head comes off */
{
  const biz = { name: 'Old Shop', employees: 2 };
  assert.equal(removeEmployee(biz, null), null);
  assert.equal(biz.employees, 1, 'the legacy headcount still comes down by one');
}

console.log('v674c: removeEmployee removes the person it was given, or nobody - OK');
