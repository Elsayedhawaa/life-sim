// A 45 m2 shop whose street serves about 9,700 items a month does not need eleven people. The floor
// ceiling alone (12 heads at 45 m2) let a player staff a shop past what its door could ever feed, and
// then billed him for the difference: his flagship read a 3,296 loss in a month it had booked 3,069.
// Pins: the hire cap is the smaller of what the floor holds and what the door feeds (plus the manager),
// the refusal says the door's number and the wage it would waste, and nobody already on the payroll is
// removed to make the cap true.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { hireBusinessEmployee } from '../src/systems/businessStaff.js';

const mk = () => {
  const s = createNewLifeState({ country: 'egy', seed: 11, birthYear: 1990, gender: 'm' });
  ensureExtendedState(s); s.year = 2026; s.month = 3; s.player.age = 36; s.money.cash = 5e6;
  return s;
};

const shop = (rotaNeeded, unitsMonth, staffCount) => ({
  id: 'biz_test', name: 'Hawaa Specialty', typeId: 'roastery_chain', country: 'egy',
  premises: { kind: 'shop', areaM2: 45, city: 'Cairo', district: 'Heliopolis' },
  staff: Array.from({ length: staffCount }, (_, i) => ({ id: 'emp' + i, name: 'Hand ' + i, role: 'barista', wageLocal: 4000, skill: 50 })),
  employees: staffCount,
  manager: { name: 'Hassan', wage: 6000 },
  lastPL: { chain: { rotaNeeded, unitsMonth, itemsPerPersonMonth: 1200 } },
});

// 1. The door, not the floor, is the cap when the street cannot feed the heads.
{
  const s = mk();
  const biz = shop(8, 9676, 9);
  s.career.businesses = [biz];
  const r = hireBusinessEmployee(s, biz, 'barista');
  assert.equal(r.ok, false, 'the tenth hand is refused on a door that feeds eight and a manager');
  assert.match(r.msg, /door serves about 9,676 items a month/, 'the refusal names what the door serves: ' + r.msg);
  assert.match(r.msg, /would add .* in wages and not one customer/, 'and says what another person would cost and not earn: ' + r.msg);
}

// 2. Under the door's rota, the hire goes through.
{
  const s = mk();
  const biz = shop(8, 9676, 3);
  s.career.businesses = [biz];
  const r = hireBusinessEmployee(s, biz, 'barista');
  assert.equal(r.ok, true, 'a shop with three hands can still take a fourth: ' + (r.msg || ''));
}

// 3. Nobody already on the payroll is removed to make the cap true.
{
  const s = mk();
  const biz = shop(4, 4800, 11);
  s.career.businesses = [biz];
  assert.equal(biz.staff.length, 11, 'the eleven stay');
  const r = hireBusinessEmployee(s, biz, 'barista');
  assert.equal(r.ok, false, 'and the twelfth is refused');
  assert.equal(biz.staff.length, 11, 'still eleven after the refusal: no forced layoff');
}
console.log('the hire is bounded by the door: the refusal names the door and the wage, and the eleven he has stay.');
