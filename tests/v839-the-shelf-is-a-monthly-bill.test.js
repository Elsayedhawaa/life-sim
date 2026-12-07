import test from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { findVentureRow } from '../src/systems/businessEngine.js';
import { renderLaunchScreen, shelfMonthRow, shelfFundNote } from '../src/ui/businessScreens.js';

/* v839 - THE SHELF IS A MONTHLY BILL, AND THE CARD SAYS SO BEFORE HE PRESSES. A shop's shelf costs about a month of its own
   goods and is bought again every month, out of the shop's own money. The screens talked about the shelf in units and in
   money only on the Money tab's Goods line, so a player could buy a shop whose shelf he could never buy twice and find out
   in month two. Two additions, both reading figures the model already writes:
   - the launch card says the shelf comes back every month and whether the shop's own money covers a month of it;
   - the shop card carries "Shelf a month", the settled month's own goods cost in money.
   Nothing here prices a shelf, changes a door, goods, rent or ceiling, or moves a month. */
const fixture = () => {
  const S = createNewLifeState({ country: 'egy', seed: 23 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 2026; S.month = 6; S.money.cash = 5e8;
  return S;
};

test('v839 the launch card says the shelf is bought again every month', () => {
  const S = fixture();
  const bp = findVentureRow(S, 'cafe');
  const html = renderLaunchScreen(S, { ...bp, lastPL: null }, {});
  assert.match(html, /The shelf it has to keep: the Goods line above, bought again every month\./,
    'the monthly shelf is named as a monthly bill');
  assert.match(html, /The shop's own money covers a month of it\./, 'and the card answers whether it can be funded');
  assert.match(html, /First stock:/, 'the opening shelf stays where it already printed, as a charge in the bill');
});

test('v839 a shop opened on a shelf it cannot buy twice is told so, with the shortfall', () => {
  const S = fixture();
  const html = shelfFundNote(S, 'egy', { goods: 5000 }, { biz: { capitalInvested: 1000 } });
  assert.match(html, /bd-note warn/, 'the warning carries its own weight on the card');
  assert.match(html, /it starts with 1,000 EGP/, 'it says what the shop starts with, not only what it lacks');
  assert.match(html, /needs 5,000 EGP of the shop's own money to buy a month of it/, 'and names the working capital it needs, in full');
  assert.match(html, /4,000 EGP short/, 'and names the figure he is short');
  assert.match(html, /run dry in its second month/, 'and what happens if he presses anyway');
});

test('v839 a shop whose own money covers the shelf is not warned', () => {
  const S = fixture();
  const html = shelfFundNote(S, 'egy', { goods: 5000 }, { biz: { capitalInvested: 5000 } });
  assert.match(html, /covers a month of it/);
  assert.doesNotMatch(html, /warn/, 'no warning tone when the money is there');
  assert.doesNotMatch(html, /short/, 'and no shortfall to name');
});

test('v839 a month with no goods cost prints no shelf line', () => {
  const S = fixture();
  assert.equal(shelfFundNote(S, 'egy', { goods: 0 }, { biz: { capitalInvested: 1e9 } }), '', 'no goods, nothing to say');
  assert.equal(shelfMonthRow(S, { goods: 0 }, 'egy'), '', 'no goods, no row');
});

test('v839 the shop card carries the shelf a month in money', () => {
  const S = fixture();
  const html = shelfMonthRow(S, { goods: 5395 }, 'egy');
  assert.match(html, /Shelf a month/, 'the row names the shelf');
  assert.match(html, /5,395 EGP/, 'in money');
  assert.match(html, /what a month of its trade costs in goods/, 'and says which figure it is');
});
