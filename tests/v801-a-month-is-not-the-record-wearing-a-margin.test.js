// v801 - A MONTH'S PROFIT IS NOT THE VENTURE RECORD WEARING A MARGIN.
// THE FAULT THIS GUARDS, found on 6d1b4819. The residual cost row was allowed to go negative, and a negative residual makes the
// month's cost total equal the venture record's scaled total whatever the month actually paid: profit = takings - record x
// (takings / record revenue), so the margin is identically one minus the record's own cost ratio. Measured on efd7572f, USA
// nine-lawyer law firm, five seeds, twelve months: 40.0 per cent in every month of every seed, and 40.0 per cent in Egypt and
// Japan too, because the record's ratio is 60 per cent in all three. Every band test that read that level was green against a
// constant rather than against the game - v221-law-margin's 35-45 band and its five-point drift ceiling, and the record's own
// before-owner margin pinned in v221-venture-labour-share. v797 refused the negative row; this test is what stops it coming
// back.
//
// WHAT IT ASSERTS, as a relationship and not a number: a trade whose costs are recorded as a ratio of takings must still show a
// margin that MOVES when its takings move, and must not sit on the record's ratio in every month. A shop whose costs are all
// rates on what it sells is the one case where a flat margin is honest, and no trade in this file is priced that way: every
// one of them carries a rent and a payroll that do not move with the door.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const B = await import('../src/systems/businessEngine.js');
const M = await import('../src/systems/businessManager.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const BS = await import('../src/systems/businessStaff.js');

const months = (country, id, seed, n, heads = 0) => {
  const S = createNewLifeState({ country, seed, familyTier: 'wealthy', birthYear: 1995 });
  ensureExtendedState(S); S.year = 2025; S.month = 3; S.player.age = 30; S.money.cash = 1e12;
  S.education.degrees.push('law');
  const bp = B.listAllBusinessVentures(S).find(b => b.id === id);
  const ev = B.evaluateBusinessLaunch(S, bp);
  const sl = M.managerShortlist(S, { country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staffRoles: [] });
  B.createBusiness(S, id, 'T', { runBy: 'manager', manager: sl[2] || sl[0], mode: 'full_time' });
  const biz = S.career.businesses.at(-1);
  /* v833 - THE CREW IS HIRED TO THE SIZE THIS CASE MEASURES, NOT LEFT TO THE LAUNCH'S. This fixture used to open the law firm
     with NINE heads without saying so, because the launch path reached the hire loop twice and hired its roster twice. With the
     double hire fixed the firm opens with six, and six is not enough capacity for its demand: measured on this tree, six heads
     sell exactly their capacity every month - takings 74,901 six months running, to the pound - so the margin moves only by
     rounding (0.2439 to 0.2462, the 0.24 points this case failed on) and the case proves nothing about a month. The nine heads
     are hired on purpose, the same firm the fixture was written against: takings 93,143 / 102,934 / 88,728 / 112,351 / 112,351 /
     102,037 and a margin spread of 16.8 points. WHAT THE DOUBLE HIRE WAS PROPPING UP is therefore this: the firm's capacity, not
     its cost model. A six-head US law firm is pinned at its ceiling every month; that is a separate question for the parent, not
     something to paper over here. */
  while (heads && biz.staff.length < heads) { S.rngState = 424242; const hired = BS.hireBusinessEmployee(S, biz, biz.staff[0]?.role || 'lawyer', null); if (!hired || hired.ok === false) break; }
  const rows = [];
  for (let m = 0; m < n; m++) {
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    for (const a of [...(biz.managerAsks || [])]) { try { M.answerManagerAsk(S, biz, a.id, true); } catch (e) {} }
    const pl = computeBusinessMonthFull(S, biz); biz.lastPL = null; if (!pl) break;
    rows.push(pl);
  }
  return { S, biz, rows };
};

for (const id of ['law_firm', 'retail_shop']) {
  const { rows } = months('usa', id, 1, 6, id === 'law_firm' ? 9 : 0);
  assert.ok(rows.length >= 4, `${id}: the fixture settles several months`);
  const margins = rows.map(pl => pl.profit / pl.revenue);
  const spread = Math.max(...margins) - Math.min(...margins);
  assert.ok(spread > 0.005,
    `${id}: the margin moves with the month (spread ${(spread * 100).toFixed(2)} points over ${rows.length} months); a flat margin is the record's ratio wearing a month, which is what efd7572f printed in every country and every seed`);

  /* and it is not the record's own ratio in every month, which is the same fault stated the other way round */
  const S0 = createNewLifeState({ country: 'usa', seed: 1 }); ensureExtendedState(S0);
  const bp = B.listAllBusinessVentures(S0).find(b => b.id === id);
  const recordMargin = 1 - (Number(bp.monthlyCostUsd2026) / Number(bp.monthlyRevUsd2026));
  const onRecord = margins.filter(m => Math.abs(m - recordMargin) <= 0.001).length;
  assert.ok(onRecord < margins.length,
    `${id}: not every month sits on the record's own ${(recordMargin * 100).toFixed(1)} per cent margin (${onRecord} of ${margins.length} do); on efd7572f every one did`);
}
console.log('ok v801 a month is not the venture record wearing a margin');
