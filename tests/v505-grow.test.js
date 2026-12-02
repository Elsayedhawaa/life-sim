import { growCandidates, growPreview, growFloor } from '../src/systems/supermarketBusiness.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
/* the test builds its own save: one supermarket project of four units, the host in business, an old save with no gear ledger */
const mk = (id, sizeSqm, monthlyRent, extra = {}) => ({ id, projectId: 'pr_1', projectName: 'Test Centre', kind: 'supermarket', district: 'Maadi', country: 'egy', era: 2026, sizeSqm, monthlyRent, salePrice: sizeSqm * 40000, rented: false, sold: false, ...extra });
const S = {
  year: 2026, month: 3, country: 'egy', money: { cash: 1e9 }, journal: [],
  propertyDev: { plots: [], projects: [], units: [
    mk('u_host', 1500, 225807, { businessId: 'biz_t', rented: true, business: { floorSqm: 1500, level: 1, staff: 8, country: 'egy' } }),
    mk('u_b', 621, 93951), mk('u_c', 523, 79518), mk('u_d', 524, 80065)
  ] }
};
const dev = S.propertyDev;
const host = dev.units.find(u => u.businessId);
const sum = k => dev.units.filter(u => u.projectId === host.projectId).reduce((n, u) => n + (Number(u[k]) || 0), 0);
const before = { a: sum('sizeSqm'), r: sum('monthlyRent'), s: sum('salePrice') };
S.money.cash = 1e9;
const c = growCandidates(S, host);
ok(c.length >= 1 && c.every(u => !u.businessId && !u.rented), 'only vacant siblings are offered');
const pv = growPreview(S, host, c[0]);
ok(pv.area === host.sizeSqm + c[0].sizeSqm, 'preview area is the sum');
const cash0 = S.money.cash;
const r = growFloor(S, host, c[0].id);
ok(r.ok, 'grow works: ' + r.msg);
ok(host.sizeSqm === pv.area && host.business.floorSqm === pv.area, 'host and business read one area');
ok(sum('sizeSqm') === before.a && sum('monthlyRent') === before.r && sum('salePrice') === before.s, 'building totals unchanged after the merge');
ok(Math.round(cash0 - S.money.cash) === pv.gearCost, 'cash fell by exactly the previewed gear cost ' + (cash0 - S.money.cash) + ' vs ' + pv.gearCost);
const have = host.business.equipment.lots.reduce((m, l) => { m[l.type] = (m[l.type] || 0) + l.quantity; return m; }, {});
ok(Object.entries(host.business.gearNeeded).every(([k, n]) => (have[k] || 0) >= n), 'the gear on the floor covers the new area, even on a save made before the gear ledger');
ok(!dev.units.some(u => u.id === c[0].id), 'absorbed unit leaves the list');
ok(!growFloor(S, host, c[0].id).ok, 'a taken unit cannot be taken twice');
console.log(fails ? 'v505 FAILED' : 'v505 grow ok'); process.exit(fails ? 1 : 0);
