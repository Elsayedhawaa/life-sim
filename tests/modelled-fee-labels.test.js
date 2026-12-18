import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';
import { childCourseQuote } from '../src/systems/educationFunding.js';

/* ITEM 7, MODELLED NUMBERS LABELLED: the school-year fees and the child's course tuition are modelled, not sourced -
   the game holds no country's published fee schedule - so the card says so beside the prices instead of printing them
   as if a school had quoted them. No figure changes; only the sentence around it. */

function card(month) {
  const S = createNewLifeState({ country: 'egy', seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.month = month; S.player.age = 40; S.money.cash = 200000;
  const ch = S.people[S.relations.fatherId];
  ch.age = 10; ch.birthYear = 2016; ch.birthMonth = 1; /* DOB age is the record now */ ch.residenceCountry = 'egy';
  S.relations.childIds = [ch.id];
  return renderPeopleTabHtml(S, { peopleSub: 'children' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

/* Closed window: the join button is there and the label rides under it. */
const january = card(1);
assert.match(january, /Both fees are modelled, not sourced/, 'the closed card labels both school fees as modelled');
assert.match(january, /no country's published fee schedule is on the record/, 'and says why, rather than calling them sourced');

/* Open window: the buttons are live and the label is still there. */
const august = card(8);
assert.match(august, /Places for the September 2026 intake are open now/, 'the open card still says the intake is open');
assert.match(august, /Both fees are modelled, not sourced/, 'and still labels the fees');

/* The course tuition carries its own label, in the same voice. */
const S = createNewLifeState({ country: 'egy', seed: 4 });
ensureExtendedState(S);
S.year = 2026; S.month = 6;
const kid = S.people[S.relations.fatherId];
kid.age = 20; kid.birthYear = 2006; kid.birthMonth = 1; kid.residenceCountry = 'egy';
S.relations.childIds = [kid.id];
assert.ok(childCourseQuote(S, kid.id), 'a 20-year-old can be funded on a course');
const courseCard = renderPeopleTabHtml(S, { peopleSub: 'children' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
assert.match(courseCard, /Course tuition: .*\(modelled\)/, 'the course tuition carries the same one phrase as every other modelled figure');
console.log('Modelled fees: the school-year fees are labelled modelled in both the open and closed states, with the reason, and the child course tuition carries the same label');
