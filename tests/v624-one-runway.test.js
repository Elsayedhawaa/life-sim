import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { businessRunway } from '../src/systems/businessGrowth.js';
import { companyRunway } from '../src/systems/companyConstruction.js';
/* v624 - ONE RUNWAY, ONE NUMBER, BOTH SCREENS. On his save the construction tile divided the account by the bills plus
   the next build instalment ("Cash lasts about 1 month" on 315,882), the home block read the month before last from a
   ledger that stopped at April (11,109 and 28 months), and the last settled month was May at -15,068 (20 months). The
   definition: the account divided by the loss of the last settled month, ordinary months only, the build instalment
   excluded and named on its own line. The tile and the home block must print the same number. */
function company() {
  const S = createNewLifeState({ country: 'egy', seed: 3 }); ensureExtendedState(S);
  S.year = 1997; S.month = 5; S.player.age = 30; S.money.cash = 1e7;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  b.construction = b.construction || {};
  /* the ledger stops a month short of the month statement, exactly as his save held it */
  b.construction.treasury = {
    balance: 315882, arrears: 0, paidIn: 2000000, takenOut: 0,
    history: [{ year: 1997, month: 4, net: -11109, wages: 9885, rent: 6580, other: 1506, revenue: 7224 }]
  };
  b.history = [{ year: 1997, month: 4, net: -11109 }, { year: 1997, month: 5, net: -15068 }];
  b.lastPL = { year: 1997, month: 5, net: -15068 };
  return { S, b };
}
{
  const { S, b } = company();
  const rw = businessRunway(S, b);
  assert.equal(rw.lastNet, -15068, 'the settled month is May, not the April the ledger stopped at');
  assert.equal(rw.lossPerMonth, 15068, 'the loss line prints May');
  assert.equal(rw.equity, 315882, 'the money is the account');
  assert.equal(rw.months, 20, '315,882 over 15,068 is 20 months');
}
{
  const { S, b } = company();
  const tile = companyRunway(S, b);
  const home = businessRunway(S, b);
  assert.equal(tile.lastNet, -15068, 'the tile reads the same settled month');
  assert.ok(Math.abs(tile.months - 315882 / 15068) < 1e-9, 'the tile divides by the settled loss, not by bills plus build');
  assert.equal(Math.floor(tile.months), home.months, 'the tile and the home block print the same number');
  assert.ok(Math.abs(tile.billMonths - 315882 / 17971) < 1e-3, 'the bills coverage is kept for the top-up ladder, named as bills');
  assert.ok(tile.months > tile.billMonths, 'a build instalment or the bills can never shrink the runway figure');
}
{
  /* a profitable company has no countdown, and the build is still named */
  const { S, b } = company();
  b.lastPL = { year: 1997, month: 5, net: 4000 };
  b.history = [{ year: 1997, month: 5, net: 4000 }];
  const tile = companyRunway(S, b);
  assert.equal(tile.months, null, 'no countdown when the month made money');
  assert.equal(tile.billMonths > 0, true, 'but the bills coverage is still known');
}
{
  /* a shop reads its own history the same way */
  const S = createNewLifeState({ country: 'usa', seed: 7 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e8;
  const b = createBusiness(S, 'retail_shop', 'Corner Shop', { mode: 'full_time' }).biz;
  b.history = [{ year: 2026, month: 2, net: -900 }, { year: 2026, month: 3, net: -1200 }];
  b.lastPL = { year: 2026, month: 3, net: -1200 };
  const rw = businessRunway(S, b);
  assert.equal(rw.lastNet, -1200, 'a shop reads its last settled month');
  assert.equal(rw.months, Math.floor(rw.equity / 1200), 'and the countdown follows from the same two numbers');
}
console.log('ok v624 one runway');
