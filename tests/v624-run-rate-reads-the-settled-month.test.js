import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { businessRunway } from '../src/systems/businessGrowth.js';
/* v624 - THE RUN RATE IS THE MONTH THAT SETTLED, WHICHEVER END THE LEDGER IS WRITTEN FROM. The company's treasury ledger is
   written newest first (index 0 is the latest month) and every other reader takes [0], but the run rate walked the array
   from the end, so a construction company read its January 1996 onboarding row: -682 on one save and -752 on another, while
   the month that settled was -15,068. Two writes disagree about the order (the company ledger is newest first, biz.history
   is oldest first), so the reader picks by date and the order stops mattering. */
function company(history, lastPL) {
  const S = createNewLifeState({ country: 'egy', seed: 3 }); ensureExtendedState(S);
  S.year = 1997; S.month = 5; S.player.age = 30; S.money.cash = 1e7;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  b.construction = b.construction || {};
  b.construction.treasury = { balance: 92395, history, arrears: 0, paidIn: 2000000, takenOut: 0 };
  if (lastPL !== undefined) b.lastPL = { year: 1997, month: 5, net: lastPL };
  return { S, b };
}
/* newest first, the way the engine writes it: the settled month is index 0 and an onboarding row sits at the end */
const newestFirst = [
  { year: 1997, month: 5, net: -15068, revenue: 19600 },
  { year: 1997, month: 4, net: -11109 },
  { year: 1996, month: 1, net: -682, note: 'onboarding' }
];
{
  const { S, b } = company(newestFirst);
  const rw = businessRunway(S, b);
  assert.equal(rw.lastNet, -15068, 'the settled month is the newest row, not the oldest');
  assert.equal(rw.lossPerMonth, 15068, 'and it is what the line prints');
  assert.equal(rw.equity, 92395, 'the money is the account');
  assert.equal(rw.months, 6, 'and the countdown follows from the same two numbers');
}
/* oldest first, the way biz.history is written: the same answer */
{
  const { S, b } = company([...newestFirst].reverse());
  const rw = businessRunway(S, b);
  assert.equal(rw.lastNet, -15068, 'the order the ledger is stored in does not change the answer');
  assert.equal(rw.months, 6);
}
/* the settled month is the newest DATED row across the ledger and the month statement: a January 1996 onboarding row
   does not beat the May 1997 statement just because the ledger is the array checked first (his save read -752 and -682
   against a month that settled at -15,068). */
{
  const { S, b } = company([{ year: 1996, month: 1, net: -752, note: 'onboarding' }], -4000);
  const rw = businessRunway(S, b);
  assert.equal(rw.lastNet, -4000, 'the newer month statement is the settled month, not the older ledger row');
}
console.log('ok v624 run rate reads the settled month');
