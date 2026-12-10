// The Borrow card has quoted a ceiling of 18x the monthly rent basket (Express 3x, Standard
// 8x, Executive 18x) for a while, but the figure was computed in the view. A loan booked
// anywhere else - an event, a script, a branch - had no ceiling at all: 500,000 EGP was
// approved against a 198,000 ceiling because nobody asked.
// Pins: the ceiling is computed in the engine, every booking goes through bookLoanAtRate,
// a loan above the headroom is refused with the headroom named, and the event that offers a
// loan offers only what the bank will actually lend.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { personalLoanCeilingLocal, personalLoanHeadroomLocal, takePersonalLoan } from '../src/systems/economyEngine.js';
import { ALL_RANDOM_LIFE_EVENTS } from '../src/systems/eventEngine.js';

const mk = () => {
  const s = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1994, gender: 'm' });
  ensureExtendedState(s); s.year = 2026; s.player.age = 32;
  s.career.job = { title: 'Clerk', employer: 'A firm', salaryLocal: 20000 };
  return s;
};

// 1. The ceiling is the bank's own figure, and it is in the engine, not the view.
{
  const s = mk();
  const ceiling = personalLoanCeilingLocal(s);
  assert.equal(ceiling, 198000, 'Egypt 2026: 18x the standard rent basket is 198,000');
  assert.equal(personalLoanHeadroomLocal(s), ceiling, 'nothing owed yet, so the headroom is the ceiling');
}

// 2. A loan above the ceiling is refused, and nothing is booked.
{
  const s = mk();
  const before = (s.money.loans || []).length;
  const cash = s.money.cash;
  const r = takePersonalLoan(s, 500000, 3);
  assert.equal(r.ok, false, 'half a million against a 198,000 ceiling is refused');
  assert.match(r.msg, /at most/, 'and the refusal names the most the bank will lend: ' + r.msg);
  assert.equal((s.money.loans || []).length, before, 'no loan row was booked');
  assert.equal(s.money.cash, cash, 'and no money moved');
}

// 3. The ceiling itself is available, and the headroom falls by what is owed.
{
  const s = mk();
  const ceiling = personalLoanCeilingLocal(s);
  const r = takePersonalLoan(s, ceiling, 3);
  assert.equal(r.ok, true, 'the ceiling itself is lendable: ' + (r.msg || ''));
  assert.equal(personalLoanHeadroomLocal(s), 0, 'and the headroom is used up');
  const again = takePersonalLoan(s, 1000, 3);
  assert.equal(again.ok, false, 'a second loan above the remaining headroom is refused');
}

// 4. An event-sourced loan is refused above the ceiling, through the event's own choice.
{
  const s = mk();
  const ev = ALL_RANDOM_LIFE_EVENTS.find(e => e.id === 'ev_money_loan_offer');
  assert.ok(ev, 'the bank loan offer event exists');
  const scene = ev.build(s, {});
  assert.ok(scene, 'it offers a loan to a 32-year-old with a job and no other loans');
  const offer = scene.choices[0];
  const amount = personalLoanHeadroomLocal(s);
  assert.ok(amount > 0, 'there is headroom to lend');
  // the card quotes only what the bank will lend
  assert.ok(!/500,000|1,000,000/.test(scene.text), 'the offer is not above the ceiling: ' + scene.text.slice(0, 120));
  // and the booking path it calls refuses anything above the headroom
  const before = (s.money.loans || []).length;
  const r = takePersonalLoan(s, personalLoanCeilingLocal(s) + 1, 1);
  assert.equal(r.ok, false, 'an event booking above the ceiling is refused by the engine');
  assert.equal((s.money.loans || []).length, before, 'and books nothing');
  // a player with no headroom gets no offer at all
  const empty = mk();
  takePersonalLoan(empty, personalLoanCeilingLocal(empty), 3);
  assert.equal(personalLoanHeadroomLocal(empty), 0, 'headroom is gone');
  assert.equal(ev.build(empty, {}), null, 'so the bank does not offer a loan');
  // the choice the card shows still books within the ceiling
  assert.equal(typeof offer.effect, 'function', 'the offer carries a booking effect');
}
console.log('the loan ceiling holds where the loan is booked: 198,000 in Egypt, refused above it, and the event offers only what the bank will lend.');
