import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const es = await import('../src/systems/estateShares.js');
/* v518 — EVERY THING NET WORTH COUNTS CAN BE SELECTED BY A STABLE ID.
   The death page estate must take its cash, savings, homes and cars out of netWorthLines, not value them again.
   Cash, savings, homes ('home:<id>') and plots already had ids; the cars were one summed 'cars' line. Each car is
   now its own line, 'car:<id>', rounded once, so a reader can pick a car out and the lines still add to the figure. */
const S = sc.createNewLifeState({ country: 'egy', seed: 33, birthYear: 1960 }); sc.ensureExtendedState(S);
S.year = 2089; S.month = 2; S.player.age = 89;
S.money.cash = 1234567.4; S.money.savings = 7654321.4;
S.cars = [{ id: 'c1', name: 'Estate wagon', valueLocal: 2000000.4 }, { id: 'c2', name: 'Roadster', valueLocal: 3000000.4 }, { id: 'c2', name: 'Twin of c2', valueLocal: 10.4 }];
S.housing.properties = [{ id: 'p1', name: 'Family home', valueInPlayerMoney: 1000000.4 }];
const lines = sc.netWorthLines(S);
const byId = Object.fromEntries(lines.map(l => [l.id, l]));
assert.equal(byId['car:c1'].value, 2000000, 'a car is its own line, rounded once');
assert.equal(byId['car:c2'].value, 3000000, 'the second car is its own line');
assert.equal(byId['car:c2'].label, 'Roadster', 'a car line carries the car name');
assert.ok(byId['car:c2#2'] && byId['car:c2#2'].value === 10, 'a repeated car id takes its position, so no car is dropped or merged');
assert.ok(!byId.cars, 'the summed cars line is gone: nothing reads it');
assert.equal(byId['home:p1'].value, 1000000, 'a home keeps its id');
assert.ok(byId.cash && byId.savings, 'cash and savings keep theirs');
assert.equal(new Set(lines.map(l => l.id)).size, lines.length, 'every id is unique');
assert.equal(lines.reduce((n, l) => n + l.value, 0), sc.computeNetWorthLocal(S), 'the lines add to the figure');
/* The header figure and the estate total are the same number: both read the lines. */
assert.equal(es.estateValue(S, 'player').total, sc.computeNetWorthLocal(S), 'the estate total is the net worth figure');
console.log('v518 ok');
