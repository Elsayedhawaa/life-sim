import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { joinSchoolWaitingList, leaveSchoolWaitingList, schoolWaitingListFor, enrollChildSchoolYear, childSchoolQuote } from '../src/systems/educationFunding.js';
import { nextIntake, schoolPlaceOpensNow } from '../src/systems/schoolCalendar.js';

const s = createNewLifeState({ country: 'egy', seed: 4 });
ensureExtendedState(s);
s.money.cash = 200000;
const child = s.people[s.relations.fatherId];
child.age = 10; child.residenceCountry = 'egy';
s.relations.childIds = [child.id];

/* A parent deciding in January can hold the September intake. */
s.year = 2026; s.month = 1;
assert.equal(schoolPlaceOpensNow(s), false, 'January is not the arrangement window');
assert.equal(nextIntake(s).monthsUntil, 8, 'the next intake is eight months away');
const r = joinSchoolWaitingList(s, child.id, 'standard');
assert(r.ok, 'joining the waiting list in January is allowed: ' + r.msg);
const w = schoolWaitingListFor(s, child);
assert.equal(w.intakeMonth, 'September');
assert.equal(w.intakeYear, 2026);
assert.equal(w.offered, false, 'the place is not offered in January');
assert.equal(w.monthsUntil, 8);
assert.equal(s.money.cash, 200000, 'joining the list charges nothing');

/* Joining twice says so instead of quietly adding a second entry. */
const again = joinSchoolWaitingList(s, child.id, 'standard');
assert.equal(again.ok, false);
assert.match(again.msg, /Already on the waiting list/);

/* Through the year the wait shortens on its own, and in July the place is still not offered but the window is open. */
s.month = 6;
assert.equal(schoolWaitingListFor(s, child).monthsUntil, 3);
s.month = 7;
assert.equal(schoolPlaceOpensNow(s), true, 'July opens the arrangement window');
assert.equal(joinSchoolWaitingList(s, child.id).ok, false, 'once places are open the list is not the route');
assert.equal(schoolWaitingListFor(s, child).offered, false, 'the intake itself is still September');

/* September: the place has come up, and taking it clears the list. */
s.month = 9;
assert.equal(schoolWaitingListFor(s, child).offered, true, 'in the intake month the place has come up');
const q = childSchoolQuote(s, child.id, 'standard');
const cash = s.money.cash;
assert(enrollChildSchoolYear(s, child.id, 'standard').ok, 'the place can be taken at the intake');
assert.equal(s.money.cash, cash - q.cost, 'and it is paid for at the intake');
assert.equal(schoolWaitingListFor(s, child), null, 'taking the place clears the waiting list');

/* A child whose year is already paid cannot be listed for another one: the record says so rather than stacking. */
s.month = 1; s.year = 2027;
const paid = joinSchoolWaitingList(s, child.id);
assert.equal(paid.ok, false, 'a running paid year blocks a second place');
assert.match(paid.msg, /already has a paid school year running/);

/* Leaving the list costs nothing and is reported honestly when nobody is on it. A second child with no paid year is
   the case the list exists for: a child starting school, or one arriving from another country mid-year. */
const second = { id: 'kid2', firstName: 'Mariam', fullName: 'Mariam', alive: true, age: 7, residenceCountry: 'egy', vitals: { smarts: 50, health: 80, happiness: 70 } };
s.people.kid2 = second;
s.relations.childIds = [child.id, 'kid2'];
assert.equal(leaveSchoolWaitingList(s, 'kid2').ok, false, 'nobody is on the list for this child');
assert(joinSchoolWaitingList(s, 'kid2').ok, 'a child with no paid year can join the list');
const before = s.money.cash;
assert(leaveSchoolWaitingList(s, 'kid2').ok);
assert.equal(s.money.cash, before, 'leaving the list charges nothing');
assert.equal(schoolWaitingListFor(s, s.people.kid2), null, 'and the record is clear afterwards');
console.log('Waiting list: joined mid-year with the intake named, no charge, no double entry, shortens by itself, the place is offered at the intake, taking it clears the list, leaving it costs nothing');
