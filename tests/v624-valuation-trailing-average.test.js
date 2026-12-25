import assert from 'node:assert/strict';
import { businessValuation } from '../src/data/businessValuation.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { ensureConstruction, companyValuation } from '../src/systems/companyConstruction.js';
/* v624 - THE EARNINGS TERM IS THE TRAILING AVERAGE OF THE MONTHS THAT SETTLED, AND IT RAMPS IN.
   One month set the whole multiple: his Manchester roastery moved 1,213,632 in a single month because one profitable month
   left the window, and two loss-makers with the same set-up shared a value exactly because a loss read as zero.
   The rule now (weak7-A SDE, src/data/businessValuation.js): the sale value is an SDE multiple, not capital PLUS a
   multiple. value = max(0.5 x capital asset floor, 2.4 x min(1, settledMonths / 12) x annualised average net of the
   newest 12 settled months) + cash + assets, and earnings above the floor is max(0, sde - floor). A month that never
   happened is not a month that earned nothing. A loss still adds nothing: the 0.5 x capital salvage floor holds. */
const shop = (months) => ({
  name: 'Hawaa Specialty, Manchester', country: 'gbr', capitalInvested: 0, retainedCash: 0,
  lastPL: null, history: months.map((net, i) => ({ year: 2026 + Math.floor(i / 12), month: (i % 12) + 1, net }))
});

/* 1. HIS MANCHESTER: twelve settled months, eleven at nothing and one at +36,120. When that month leaves the window the
   value must move by the profit times 28.8 divided by twelve, not by 28.8 times the profit. */
{
  const withGood = shop([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 36120]);
  const without = shop([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const before = businessValuation(withGood);
  const after = businessValuation(without);
  assert.equal(before, Math.round(36120 * 28.8 / 12), 'the good month is averaged over the twelve months it sits in');
  assert.equal(before - after, Math.round(36120 * 28.8 / 12), 'one month leaving moves the value by profit x 28.8 / 12');
  assert.notEqual(before - after, Math.round(36120 * 28.8), 'and not by 28.8 x the profit: that was the -1,213,632 swing');
}
/* 2. TWO LOSS-MAKERS WITH THE SAME ASSETS SHARE THE FLOOR. Different losses, same value, and it is the asset line. */
{
  const a = businessValuation(shop([-3628, -3628, -3628]));
  const b = businessValuation(shop([-4493, -4493, -4493]));
  const c = businessValuation({ ...shop([-3628]), capitalInvested: 94391 });
  const d = businessValuation({ ...shop([-4493]), capitalInvested: 94391 });
  assert.equal(c, d, 'two losing branches on the same set-up cost read one value');
  assert.equal(c, Math.round(94391 * 0.5), 'and that value is the 0.5 x capital asset floor, not a loss-adjusted one');
  assert.equal(a, 0, 'with no capital in it, a loss-maker is worth nothing rather than a negative');
}
/* 3. THE RAMP IS LINEAR IN THE MONTHS THAT SETTLED: 28.8 x min(1, settled / 12). */
{
  const one = businessValuation(shop([12000]));
  const six = businessValuation(shop([12000, 12000, 12000, 12000, 12000, 12000]));
  const twelve = businessValuation(shop(new Array(12).fill(12000)));
  assert.equal(one, Math.round(12000 * 28.8 * (1 / 12)), 'one settled month earns a twelfth of the multiple');
  assert.equal(six, Math.round(12000 * 28.8 * (6 / 12)), 'six settled months earn half of it');
  assert.equal(twelve, Math.round(12000 * 28.8), 'twelve settled months earn all of it');
  assert.ok(one < six && six < twelve, 'and the ramp only goes up');
}
/* 4. THE AVERAGE DIVIDES BY THE MONTHS THAT SETTLED, NOT BY TWELVE. A month that never happened is not a zero month. */
{
  const two = businessValuation(shop([5000, 5000]));
  assert.equal(two, Math.round(5000 * 28.8 * (2 / 12)), 'two settled months at 5,000 are averaged over two, ramped at two twelfths');
  const zeroMonth = businessValuation(shop([5000, 0, 5000]));
  assert.equal(zeroMonth, Math.round((10000 / 3) * 28.8 * (3 / 12)), 'a month that settled at zero does count as a zero');
}
/* 5. NO SETTLED MONTH IS STILL WORTH ITS ASSETS, NOT A PROJECTION. */
{
  const fresh = businessValuation({ name: 'New shop', country: 'gbr', capitalInvested: 50000, retainedCash: 0, history: [], lastPL: null });
  assert.equal(fresh, Math.round(50000 * 0.5), 'a business that has not closed a month is worth its asset floor alone (0.5 x capital)');
}
/* 6. THE CONSTRUCTION COMPANY SMOOTHS ITS OWN BOOKS THE SAME WAY: 24 x min(1, settled / 12) x average kept. */
{
  const S = createNewLifeState({ country: 'egy', seed: 21 }); ensureExtendedState(S);
  S.year = 2027; S.month = 6; S.player.age = 35; S.money.cash = 1e8;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  b.enterprise.stage = 'trading'; ensureConstruction(S, b);
  const rows = [];
  for (let i = 1; i <= 12; i++) rows.push({ year: 2026 + Math.floor((i - 1) / 12), month: ((i - 1) % 12) + 1, net: 0, contractIn: 0, materials: 0, wages: 0, rent: 0, other: 0 });
  rows[0].net = 36120;
  b.construction.treasury.history = rows.slice().reverse(); /* the ledger is newest first */
  b.equipment = { lots: [] }; b.brandValue = 0;
  const withGood = companyValuation(S, b).goodwill;
  rows[0].net = 0;
  const without = companyValuation(S, b).goodwill;
  assert.equal(withGood, Math.round(36120 * 24 / 12), 'the good month is averaged over the twelve it sits in');
  assert.equal(withGood - without, Math.round(36120 * 24 / 12), 'and one month leaving moves it by profit x 24 / 12');
  assert.notEqual(withGood - without, Math.round(36120 * 24), 'not by 24 x the profit');
}
console.log('ok v624 valuation trailing average');
