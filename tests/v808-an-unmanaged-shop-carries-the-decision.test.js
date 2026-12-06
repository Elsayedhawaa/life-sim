import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { unmanagedCardLine } from '../src/systems/businessCapacity.js';

/* v808 - AN UNMANAGED SHOP CARRIES THE DECISION, NOT THE PUNISHMENT. Parent ruling, 6 Dec 2026: the unmanaged slide stays cut,
   because "a slide he can only watch is a punishment with no decision in it" - and the card must not answer with "nothing is
   being charged for it today", which is true and useless. The choice the model offers is a manager, which takes the shop's hours
   off his week, and a shop abroad needs the distance said out loud: his own hours do not cross a border.

   Two of his four shops are exactly this today - Manchester and Edinburgh, both unmanaged because he is in Egypt. The assertions
   are on the sentence the card prints, and on the branch that must stay silent: a managed shop is never lectured. */
const shop = (country) => {
  const S = createNewLifeState({ country: 'gbr', seed: 5 });
  ensureExtendedState(S);
  S.year = 1998; S.month = 8; S.money.cash = 1e9; S.player.age = 30;
  const biz = createBusiness(S, 'roastery_chain', 'T', { runBy: 'self', mode: 'part_time' }).biz;
  S.country = country;              // where he is
  S.career.businesses = [biz];
  biz.manager = null;
  return [S, biz];
};

test('v808 a shop abroad is not sold a manager on hours that were never there', () => {
  const [S, biz] = shop('egy');     // the shop is in gbr, he is in egy
  const line = unmanagedCardLine(S, biz);
  assert.equal(line.speaks, true, 'an unmanaged shop speaks');
  assert.match(line.sentence, /cannot reach this shop, because they do not cross a border/, 'the distance is stated once: ' + line.sentence);
  assert.equal((line.sentence.match(/do not cross a border/g) || []).length, 1, 'and not said twice: ' + line.sentence);
  assert.doesNotMatch(line.sentence, /\b(GBR|EGY|USA)\b/, 'no country code on the card: ' + line.sentence);
  assert.doesNotMatch(line.sentence, /free them for another shop/,
    'a manager cannot free hours from a shop his hours were never in: ' + line.sentence);
  assert.doesNotMatch(line.sentence, /\blever\b/, 'and no model word: ' + line.sentence);
  assert.doesNotMatch(line.sentence, /manager/i, 'no advice about a manager under a paragraph about his costs: ' + line.sentence);
  assert.match(line.sentence, /It runs on the \d+ people you hired\.$/, 'it ends on the fact that decides the case: ' + line.sentence);
});

test('v808 an empty shop abroad is offered the cheapest way out first', () => {
  const [S, biz] = shop('egy');     // abroad, and nobody on the floor: his Edinburgh
  biz.staff = []; biz.employees = 0;
  const line = unmanagedCardLine(S, biz);
  assert.match(line.sentence, /nobody behind the counter, so it serves no customer/, 'it says nobody serves it: ' + line.sentence);
  assert.match(line.sentence, /hire somebody behind the counter, or close it/,
    'and offers the hire, which is the only one of the two that puts a person on the floor: ' + line.sentence);
  assert.doesNotMatch(line.sentence, /manager/, 'a manager alone serves nobody, so it is not offered as the way out: ' + line.sentence);
});

test('v808 a shop at home keeps the manager claim, because there it is true', () => {
  const [S, biz] = shop('gbr');     // the shop is in the country he is in
  biz.ownerManaged = false;         // and he is not giving it his hours either
  const staffed = unmanagedCardLine(S, biz);
  assert.match(staffed.sentence, /runs on the \d+ people you hired/, 'it says what the shop runs on: ' + staffed.sentence);
  assert.match(staffed.sentence, /Running it yourself would take the \d+ hours a week it needs, or a manager would cover those hours and leave your week free for another shop/,
    'and the manager claim is kept at home, as the alternative to his own week: ' + staffed.sentence);
  assert.doesNotMatch(staffed.sentence, /cross a border/, 'a shop in his own country is not told about borders: ' + staffed.sentence);
  biz.staff = []; biz.employees = 0;
  const empty = unmanagedCardLine(S, biz);
  assert.match(empty.sentence, /nobody behind the counter, so it serves no customer/, 'and a shop with no hands says that: ' + empty.sentence);
  assert.match(empty.sentence, /hire somebody behind the counter, or work the \d+ hours a week yourself/,
    'and at home the owner\'s own hours are one of the ways out, with the verb and the person named: ' + empty.sentence);
  assert.doesNotMatch(empty.sentence, /manager/, 'and no manager, for the same reason as abroad: ' + empty.sentence);
});

/* v809 - NO BRANCH ENDS ON A WORD THAT WANTS SOMETHING AFTER IT. "or your own hours would" read as a sentence that got cut off
   in place on a card, where there is no next line to rescue it. Every branch has to finish its verb and name who does it. */
test('v809 every branch of the note is a finished sentence', () => {
  const seen = [];
  for (const where of ['egy', 'gbr']) for (const hands of [2, 0]) {
    const [S, biz] = shop(where);
    if (where === 'gbr') biz.ownerManaged = false;   // at home, unmanaged means he is not giving it his week either
    if (!hands) { biz.staff = []; biz.employees = 0; }
    const line = unmanagedCardLine(S, biz);
    assert.doesNotMatch(line.sentence, /\b(would|could|will|can|might|should|must|to|or|and|because|if)\s*\.\s*$/,
      'not on an auxiliary with nothing after it: ' + line.sentence);
    for (const clause of line.sentence.split(/(?<=\.)\s+/)) {
      assert.ok(clause.trim().split(/\s+/).length >= 4, 'no stub clause: ' + clause + ' in ' + line.sentence);
    }
    seen.push(line.sentence);
  }
  assert.equal(seen.length, 4, 'all four branches were read');
});

test('v808 a managed shop is never lectured', () => {
  const [S, biz] = shop('egy');
  biz.manager = { personId: null, wageLocal: 3000, loyalty: 70, skill: 60 };
  const line = unmanagedCardLine(S, biz);
  assert.equal(line.speaks, false, 'a managed shop prints nothing here');
});
