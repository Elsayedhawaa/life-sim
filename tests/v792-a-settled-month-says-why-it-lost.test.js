/* v792 - A SETTLED MONTH THAT LOST SAYS WHY IT LOST. The shelf card already says nobody runs the shop and that the shelf is
   fine; neither is the reason a month goes under. This reads the month's own figures and names the payroll, so a shop dying of
   its wage bill is told that, and a shop dying of its rent is not blamed on the team. The figure the payroll rows already
   print is not printed a second time. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const { renderBusinessWorkspace, renderBranchScreen } = await import('../src/ui/businessScreens.js');
/* the card's own money format: separators, no decimals, the shop's currency code */
const money = (S, v, cur) => { const n = Math.round(Number(v) || 0); return `${n < 0 ? '\u2212' : ''}${Math.abs(n).toLocaleString('en-US')} ${cur === 'egy' ? 'EGP' : cur === 'gbr' ? 'GBP' : cur}`; };

function shop({ rent = 40000, staff = 8, wage = 1500, country = 'egy' } = {}) {
  const S = createNewLifeState({ country, seed: 17 }); ensureExtendedState(S);
  S.year = 2026; S.month = 6; S.player.age = 34; S.money.cash = 5e7;
  const biz = createBusiness(S, 'cafe', 'Fixture Cafe', { runBy: 'self', mode: 'full_time' }).biz;
  biz.premises = { kind: 'rented', unitId: 'comm_shop', label: 'Small shop', monthlyRentLocal: rent, conditionPct: 90, leaseMonthsLeft: 12, district: 'Maadi' };
  biz.staff = [];
  for (let i = 0; i < staff; i++) biz.staff.push({ id: 's' + i, name: 'P' + i, role: 'chef', skill: 50, morale: 70, wageLocal: wage, monthlyHours: 160 });
  /* Weak2 repin: settled-month fixture; age past the opening ramp, so the door is the settled door.
     The shelf is NOT doubled (ruling 2026-12-21): the opening shelf already serves the settled month's
     takings (114,990 either way at 20,000 rent), and doubling it only doubles the spoilage write-off
     (9,633 to 19,159) - an overstocked month, not a settled one. */
  biz.foundedYear -= 2; biz.premises.rentedYear = S.year - 2;
  biz.lastPL = computeBusinessMonthFull(S, biz);
  biz.lastPL.year = 2026; biz.lastPL.month = 6;
  return { S, biz, country };
}
const notes = (html) => [...String(html).matchAll(/<div class="bd-note">([^<]*)<\/div>/g)].map(m => m[1].replace(/&#39;/g, "'"));
const story = (html) => notes(html).filter(n => /^The month took /.test(n));

test('a losing month reads its own figures and names the biggest cost, not the team', () => {
  const { S, biz, country } = shop({ rent: 200000 });
  const pl = biz.lastPL;
  assert.ok(pl.net < 0, 'the fixture loses: ' + pl.net);
  const s = story(renderBusinessWorkspace(S, biz, 'overview'));
  assert.equal(s.length, 1, 'one line about the month: ' + JSON.stringify(s));
  assert.ok(s[0].includes(money(S, pl.revenue, country)), 'the takings are the month own: ' + s[0]);
  assert.ok(s[0].includes(money(S, pl.costs, country)), 'the costs are the month own: ' + s[0]);
  assert.ok(/the rent at /.test(s[0]), 'the rent is the line that sank it: ' + s[0]);
  assert.ok(!/payroll was \d/.test(s[0]), 'the payroll figure is on the card already: ' + s[0]);
});

test('a shop dying of payroll says the payroll is the biggest cost', () => {
  /* v795 moved this fixture's balance, not the rule it asserts. The shop's goods and bills line rose from 56,660 to 62,005 when
     the shelf month started charging for what the shop serves, which pushed it above the 60,000 payroll the row's five heads
     cost, so the fixture no longer died of its payroll. It now carries a payroll that is the biggest line by 17,995 (ten heads
     at 8,000 against the same 62,005), which is what the test is about; nothing in the model is changed to make this true.
     Route (b) moved it again: a new shop carries its shelf at current catalogue costs, so the other-costs line rose to
     83,397 against the 80,000 payroll. Twelve heads at 8,000 puts wages at 96,000, the biggest line again. Fixture only;
     no assertion changed. */
  const { S, biz } = shop({ rent: 40000, staff: 12, wage: 8000 });
  const pl = biz.lastPL;
  assert.ok(pl.net < 0 && pl.wages > pl.rent && pl.wages > pl.other, 'the fixture dies of wages: wages ' + pl.wages + ' rent ' + pl.rent + ' other ' + pl.other);
  const s = story(renderBusinessWorkspace(S, biz, 'overview'));
  assert.equal(s.length, 1, JSON.stringify(s));
  assert.ok(/The payroll was the biggest of those costs\./.test(s[0]), 'the payroll is named as the reason: ' + s[0]);
});

test('a month that made money says nothing about why it lost', () => {
  /* v886 - THE FIXTURE'S RENT, NOT THE RULE. This fixture was calibrated on the pre-v879 month: at 40,000 rent and eight
     chefs the cafe took 114,990 EGP and cost 110,372, so it earned 4,618. v879 then priced the month from the cafe's own
     catalogue instead of the estimate, which put the goods and bills line up by 16,669 on the same takings, and the same
     shop now costs 127,041 and loses 12,051 - so the fixture stopped being a month that earned, which is the only thing this
     test is about. The rent comes down to 20,000 EGP, which is a Maadi shop of this size at the Cairo median of 592 EGP a
     square metre a month (123 advertised positions read 2026-12-07), and the month earns 9,147. Nothing in the model is
     changed to make this true, and the assertions and the story's wording are untouched.
     Weak2 then lowered the rent again to 10,000 when employer on-costs and the equipment reserve landed; the ruling
     of 2026-12-21 puts it back to 20,000. At 20,000 with the settled shelf (see shop()) the month takes 114,990,
     costs 110,371 - including 2,280 of employer on-costs and 6,428 of equipment reserve - and earns 3,959. */
  const { S, biz } = shop({ rent: 20000, staff: 8 });
  assert.ok(biz.lastPL.net > 0, 'the fixture earns: ' + biz.lastPL.net);
  assert.deepEqual(story(renderBusinessWorkspace(S, biz, 'overview')), []);
});

test('a business that has not settled a month gets no story', () => {
  const { S, biz } = shop({ rent: 200000 });
  biz.lastPL = null;
  assert.deepEqual(story(renderBusinessWorkspace(S, biz, 'overview')), []);
});

test('a branch card carries the story and prints the payroll with the headcount', () => {
  const { S, biz, country } = shop({ rent: 200000 });
  biz.isBranch = true; biz.parentBusinessId = 'biz_parent';
  const pl = biz.lastPL;
  const s = story(renderBranchScreen(S, null, biz, 'overview'));
  assert.equal(s.length, 1, 'the branch says it too: ' + JSON.stringify(s));
  assert.ok(s[0].includes(money(S, pl.revenue, country)) && s[0].includes(money(S, pl.costs, country)), s[0]);
  const payroll = Math.round(Number(pl.wages) + Number(pl.manager || 0));
  assert.ok(s[0].includes(money(S, payroll, country)), 'the branch card prints no payroll row, so the story carries it: ' + s[0]);
  assert.ok(/ for \d+ (person|people)/.test(s[0]), 'and says how many people it pays: ' + s[0]);
});

test('a month settled before the roster was kept says the wage bill belongs to no team', () => {
  const { S, biz, country } = shop({ rent: 40000, staff: 8 });
  const pl = biz.lastPL;
  delete pl.staffWages; delete pl.benefits;
  pl.wages = 9876;
  pl.net = -1000; pl.costs = Math.round(pl.costs);
  const s = story(renderBusinessWorkspace(S, biz, 'overview'));
  assert.equal(s.length, 1, JSON.stringify(s));
  assert.ok(s[0].includes(money(S, 9876, country)), 'the old wage bill is named: ' + s[0]);
  assert.ok(/settled before the roster was kept/.test(s[0]), 'and owned by no team: ' + s[0]);
  assert.ok(!/The payroll was /.test(s[0]), 'it is not called a payroll the Team tab can show: ' + s[0]);
});

test('a losing month with no payroll blames the rent and the bills, not a team', () => {
  const { S, biz } = shop({ rent: 40000, staff: 0 });
  const pl = biz.lastPL;
  pl.wages = 0; pl.staffWages = 0; pl.benefits = 0; pl.manager = 0;
  const s = story(renderBusinessWorkspace(S, biz, 'overview'));
  assert.equal(s.length, 1, JSON.stringify(s));
  assert.ok(/Nobody is on the payroll/.test(s[0]), s[0]);
});
