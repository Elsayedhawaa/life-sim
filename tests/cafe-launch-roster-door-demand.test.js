// Elsayed ruling, 11 Dec 2026: the cafe/roastery launch roster is sized to door demand, the player
// may hire above it, the card says crew beyond the door adds cost not trade, and part-time is
// labelled owner-hours only (it does not shrink the door or the crew).
// Before: an Egypt cafe opened with 4/6/8 hires at 45/90/180 m2 (coverage scaled with frontage)
// while its door workload was 2/2/3 heads, and part-time hired fewer people for the same door.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js');
const P = await import('../src/systems/businessPremises.js');
const B = await import('../src/systems/businessEngine.js');
const bm = await import('../src/systems/businessMonthly.js');
const bs = await import('../src/ui/businessScreens.js');
const { hireBusinessEmployee, staffCeilingV829 } = await import('../src/systems/businessStaff.js');

const mk = (country = 'egy') => {
  const S = sc.createNewLifeState({ country, seed: 5, familyTier: 'wealthy', birthYear: 1995 });
  sc.ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  return S;
};

// 1. Launch roster = door workload heads, not coverage, at every floor size; part-time hires the
//    same crew as full-time (owner hours only); a manager takes one rota place.
for (const trade of ['cafe', 'roastery_chain']) {
  for (const area of [45, 90, 180]) {
    const ft = P.launchOpeningRoster(mk(), trade, { areaM2: area, mode: 'full_time', runBy: 'self', country: 'egy', floorTrim: true, monthlyRev: 200000, capitalInvested: 500000 });
    assert.equal(ft.heads, ft.doorHeads, `${trade} ${area}m2 opens with its door heads (${ft.heads} vs door ${ft.doorHeads}, coverage ${ft.coverageHeads})`);
    assert.ok(ft.heads < ft.coverageHeads, `${trade} ${area}m2 no longer hires the coverage crew`);
    const pt = P.launchOpeningRoster(mk(), trade, { areaM2: area, mode: 'part_time', runBy: 'self', country: 'egy', floorTrim: true, monthlyRev: 200000, capitalInvested: 500000 });
    assert.equal(pt.heads, ft.heads, `${trade} ${area}m2 part-time crew is the full-time crew: owner hours only`);
    const mgr = P.launchOpeningRoster(mk(), trade, { areaM2: area, mode: 'full_time', runBy: 'manager', country: 'egy', floorTrim: true, monthlyRev: 200000, capitalInvested: 500000 });
    assert.equal(mgr.heads, ft.heads - 1, `${trade} ${area}m2 manager is one of the door crew, not one on top`);
  }
}

// 2. A real Egypt cafe launch: full-time and part-time open with the same crew and serve the same
//    door; part-time is not a cheaper shop with half the custom.
{
  const opened = {};
  for (const mode of ['full_time', 'part_time']) {
    const S = mk();
    const r = B.createBusiness(S, 'cafe', 'T', { mode, runBy: 'self' });
    assert.ok(r && r.ok !== false, `egy cafe ${mode} launches`);
    const biz = S.career.businesses.at(-1);
    const pl = bm.computeBusinessMonthFull(S, biz, { varianceOff: true });
    opened[mode] = { staff: biz.staff.length, revenue: Math.round(pl.revenue), wanted: Math.round(pl.chain.wantedUnits) };
  }
  assert.equal(opened.part_time.staff, opened.full_time.staff, 'part-time opens with the full-time crew');
  assert.equal(opened.part_time.wanted, opened.full_time.wanted, 'part-time door is the full-time door');
  assert.equal(opened.part_time.revenue, opened.full_time.revenue, 'part-time serves the same door');
}

// 3. The player may hire above the door; the hire goes through and says it adds cost, not trade.
//    Only the floor itself refuses.
{
  const S = mk();
  const biz = {
    id: 'biz_test', name: 'Hawaa Specialty', typeId: 'roastery_chain', country: 'egy',
    premises: { kind: 'shop', areaM2: 45, city: 'Cairo', district: 'Heliopolis' },
    staff: Array.from({ length: 9 }, (_, i) => ({ id: 'emp' + i, name: 'Hand ' + i, role: 'barista', wageLocal: 4000, skill: 50 })),
    employees: 9, manager: { name: 'Hassan', wage: 6000 },
    lastPL: { chain: { rotaNeeded: 8, unitsMonth: 9676, itemsPerPersonMonth: 1200 } },
  };
  S.career.businesses = [biz];
  const r = hireBusinessEmployee(S, biz, 'barista');
  assert.equal(r.ok, true, 'hiring above the door is allowed: ' + r.msg);
  assert.equal(biz.staff.length, 10, 'the tenth hand is on the payroll');
  assert.match(r.msg, /Crew beyond the door adds cost, not trade/, 'and the message says what the extra hand does not bring: ' + r.msg);
  assert.match(r.msg, /door serves about 9,676 items a month/, 'naming the door: ' + r.msg);

  const ceiling = staffCeilingV829(biz);
  while (biz.staff.length < ceiling) biz.staff.push({ id: 'fill' + biz.staff.length, name: 'Fill', role: 'barista', wageLocal: 4000, skill: 50 });
  const full = hireBusinessEmployee(S, biz, 'barista');
  assert.equal(full.ok, false, 'the floor itself still refuses');
  assert.match(full.msg, /already holds \d+ staff for its floor/, full.msg);
}

// 4. The card says it before he presses: door-sized crew, beyond-door cost, owner-hours-only part-time.
{
  assert.match(bm.launchRowWords('part_time', 'cafe').partTime, /owner hours only/, 'cafe part-time is labelled owner hours only');
  assert.match(bm.launchRowWords('part_time', 'roastery_chain').partTime, /owner hours only/, 'roastery part-time is labelled owner hours only');
  const S = mk(); S.money.cash = 9e7;
  const card = bs.renderLaunchScreen(S, B.findVentureRow(S, 'cafe'), {});
  assert.match(card, /opens with the crew its door needs/, 'launch card names the door-sized crew');
  assert.match(card, /crew beyond the door adds cost, not trade/, 'launch card warns beyond the door');
  assert.match(card, /owner hours only/, 'launch card labels part-time owner hours only');
  assert.doesNotMatch(card, /smaller rota/, 'no smaller-rota story on a cafe card');
}
console.log('cafe/roastery launch roster is sized to the door, hiring above it is allowed with the cost-not-trade warning, and part-time is owner hours only.');
