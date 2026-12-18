import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { techAction } from '../src/systems/techStartup.js';
import { catalogAction } from '../src/systems/companyCatalog.js';
import { inputAction } from '../src/systems/companyInputUI.js';
import { hireBusinessEmployee } from '../src/systems/businessStaff.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';

/* v651 - A STARTUP'S RESERVE IS A SEPARATE POCKET. A month it pays from moves the household by zero, and every part is a real line:
   revenue in, costs out, the reserve draw in, and any part nothing could pay carried as arrears. Before this the household got the
   whole revenue, nobody was charged the costs and the reserve gave up only the net loss. */
function month(reserve, cash) {
  const base = createNewLifeState({ country: 'usa', seed: 44 }); ensureExtendedState(base);
  base.year = 2026; base.month = 2; base.player.age = 30; base.money.cash = 1e8;
  const biz = createBusiness(base, 'tech_founder', 'Pocket', { mode: 'full_time' }).biz;
  biz.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: 5000, conditionPct: 90, leaseMonthsLeft: 12 };
  techAction(base, biz, 'niche', 'saas'); biz.tech.stage = 'live'; biz.tech.users = 1000;
  catalogAction(base, biz, 'enable'); inputAction(base, biz, 'enable');
  for (const r of ['developer', 'designer', 'sales', 'support', 'cto']) assert.ok(hireBusinessEmployee(base, biz, r).ok, r);
  for (const e of biz.staff) e.wageLocal = Math.round(e.wageLocal * 40); /* payroll above revenue, so the month is a loss with revenue in it */
  biz.tech.reserve = reserve; if (cash !== undefined) { base.money.cash = cash; base.money.savings = 0; }
  for (const i of Object.values(biz.inputs.inputs)) if (!biz.inputs.metered) inputAction(base, biz, 'order', i.id, 'half');
  const a = structuredClone(base), c = structuredClone(base); c.career.businesses = []; c.career.business = null;
  a.month++; c.month++;
  const before = a.money.cash, ctl = c.money.cash;
  settleHouseholdMonth(a); settleHouseholdMonth(c);
  const b = a.career.businesses[0];
  return { delta: (a.money.cash - before) - (c.money.cash - ctl), pl: b.lastPL, reserveLeft: b.tech.reserve, reserveBefore: reserve, a };
}
{ /* the reserve covers the whole loss */
  const r = month(1e8), pl = r.pl;
  assert.ok(pl.revenue > 0 && pl.net < 0 && pl.fundingUsed === -pl.net, 'a month with revenue, a loss and a reserve that covers it');
  assert.equal(r.delta, 0, 'the household moves by zero');
  assert.equal(r.reserveBefore - r.reserveLeft, -pl.net, 'the reserve gave up exactly the loss');
}
{ /* two-lives repin: the reserve covers part, drains to nothing, and the uncovered remainder stands as company arrears; personal cash does not move */
  const r = month(2000), pl = r.pl;
  assert.equal(pl.fundingUsed, 2000); assert.equal(pl.unfunded, -pl.net - 2000);
  assert.equal(r.delta, 0, 'the household is not charged what the reserve did not cover');
  assert.equal(r.reserveLeft, 0);
  assert.equal(r.a.career.businesses[0].tech.arrears, pl.unfunded, 'the uncovered remainder is company arrears, recorded once');
}
{ /* two-lives repin: no reserve, the whole loss stands as company arrears and personal cash does not move */
  const r = month(0), pl = r.pl;
  assert.equal(r.delta, 0, 'an unfunded month is not the owner bill');
  assert.equal(r.a.career.businesses[0].tech.arrears, pl.unfunded, 'one loss is recorded once, as arrears');
}
{ /* he genuinely cannot pay: arrears are the shortfall below his floor and nothing else */
  const r = month(0, 1000), pl = r.pl, b = r.a.career.businesses[0];
  assert.ok(pl.carried > 0 && b.tech.arrears === pl.carried, 'arrears are written only here');
  assert.ok(r.delta >= -1000 - 1, 'his cash is not driven below nothing: ' + r.delta);
}
console.log('tech-reserve-pocket ok');
