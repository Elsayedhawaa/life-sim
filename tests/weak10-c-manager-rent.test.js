/* Weak10-C: manager-run Egypt cafe + rent-0 launch path.
   Measured on weak10 integrated tree (Egypt 2025, rich fixture,
   manager skill 50 at launch-estimate wage 9,602/mo, capital
   628,195): self-run cafe household net +0.806x capital over three
   settled years, manager-run -0.871x, trails by 1.677x capital.
   That is genuine economics, not a printer in reverse to bend:
   the manager wage alone is 115k/yr against a cafe whose steady
   manager month the launch card itself prices at a small loss, and
   the owner hours/repeat trade go with the owner. What must hold
   for a tester is that the launch card says so plainly before the
   player commits, and the wage quoted is the wage charged.
   Rent-0 launch: only tech_founder launches at rent 0 (home
   studio, design call v638); every other trade that opens in the
   Egypt fixture rents a real unit at rent > 0, and a home-allowed
   trade still rents unless it is the tech founder. */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const bizM = await import('../src/systems/businessEngine.js');
const econ = await import('../src/systems/economyEngine.js');

function egypt() {
  const S = createNewLifeState({ country: 'egy', birthYear: 1990, seed: 99, wealthClass: 'rich' });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2025; S.month = 1;
  S.money.cash = 20000000; S.money.savings = 0;
  S.legal.citizenships = ['egy'];
  S.housing.mode = 'parents'; S.housing.monthlyRent = 0;
  return S;
}

/* 1. No rent-0 launch outside tech_founder. */
for (const type of ['cafe', 'bakery', 'salon', 'fruit_stall', 'ecommerce', 'tutoring_center', 'repair_counter', 'restaurant', 'gym', 'bookstore']) {
  const S = egypt();
  const r = bizM.createBusiness(S, type, 'Probe ' + type, {});
  const b = (S.career.businesses || []).find(x => x.typeId === type);
  assert.ok(r.ok && b, `${type} opens: ${r.msg || ''}`);
  assert.equal(b.premises.kind, 'rented', `${type} launches rented, not rent-0 home`);
  assert.ok(b.premises.monthlyRentLocal > 0, `${type} launch rent ${b.premises.monthlyRentLocal} > 0`);
}

/* 2. Manager wage quoted at launch is the wage on the record, and
      a settled manager month charges it in the P&L manager line. */
{
  const S = egypt();
  const ev = bizM.evaluateBusinessLaunch(S, bizM.findVentureRow(S, 'cafe'));
  assert.ok(ev.managerWageEstimateLocal > 0, 'manager wage estimate quoted');
  const r = bizM.createBusiness(S, 'cafe', 'Manager Cafe', {
    runBy: 'manager',
    manager: { name: 'Probe Manager', skill: 50, wage: ev.managerWageEstimateLocal, loyalty: 60, policy: 'safe' },
  });
  assert.ok(r.ok, `manager cafe opens: ${r.msg || ''}`);
  const b = S.career.businesses.find(x => x.typeId === 'cafe');
  assert.equal(b.manager.wage, ev.managerWageEstimateLocal, 'manager wage on record equals launch quote');
  S.month = 2; econ.settleHouseholdMonth(S);
  assert.ok(b.lastPL, 'manager month settled');
  const lines = JSON.stringify(b.lastPL);
  assert.ok(lines.includes(String(ev.managerWageEstimateLocal)) || Number(b.lastPL.manager) === ev.managerWageEstimateLocal,
    `settled P&L carries manager wage ${ev.managerWageEstimateLocal}: ${lines.slice(0, 300)}`);
}

/* 3. The zombie: sole hand quits under a manager, manager rehires.
      Before the fix the Egypt manager cafe took 0 a month from
      month 27 against about 50,000 of costs, forever. */
{
  const staffM = await import('../src/systems/businessStaff.js');
  const S = egypt();
  const ev = bizM.evaluateBusinessLaunch(S, bizM.findVentureRow(S, 'cafe'));
  const r = bizM.createBusiness(S, 'cafe', 'Zombie Cafe', {
    runBy: 'manager',
    manager: { name: 'Probe Manager', skill: 50, wage: ev.managerWageEstimateLocal, loyalty: 60, policy: 'safe' },
  });
  assert.ok(r.ok, `manager cafe opens: ${r.msg || ''}`);
  const b = S.career.businesses.find(x => x.typeId === 'cafe');
  assert.equal(b.staff.length, 1, 'manager cafe starts with one hand');
  b.staff[0].morale = 0;
  /* force the quit path deterministically: empty the roster the way
     a quit does, then run the tick with a quitter on record */
  const quitter = b.staff[0];
  b.staff = [];
  const cashBefore = S.money.cash;
  /* drive the real tick: restore the quitter at morale 0 and let
     tickEmployeeChoice decide; retry months until they walk */
  b.staff = [quitter];
  let hired = false;
  for (let i = 0; i < 24 && !hired; i++) {
    S.month = (i % 12) + 1; S.year = 2025 + Math.floor(i / 12);
    if (b.staff.length) b.staff[0].morale = 0;
    staffM.monthlyStaffTick(S, b);
    hired = b.staff.length > 0 && b.staff[0].id !== quitter.id;
  }
  assert.ok(hired, 'manager hired a replacement after the sole hand quit');
  assert.ok(S.money.cash < cashBefore, 'replacement starting cost was charged');
  const journal = JSON.stringify(S.journal || S.timeline || []);
  assert.ok(/hired a replacement/.test(journal), 'journal names the manager rehire');
}

console.log('weak10-c manager/rent pass');
