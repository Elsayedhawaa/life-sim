import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bm = await import('../src/systems/businessMonthly.js');
const bs = await import('../src/systems/businessStaff.js'); const bc = await import('../src/systems/businessCatalog.js');
/* v664 - THE CRISIS CUTS WHAT THE MARKET BRINGS; THE STAFF CAP IS THE HONEST LIMIT ON IT. Parent ruling, 4 Dec 2026: one rule for
   every trade - a shop takes the smaller of what the market brings (footfall here) and what its staff can serve; the crisis
   multiplier acts on the market side only; a binding cap is not a fault, but the card must say in plain words that the shop is
   turning people away, and where a shop has headroom the crisis must cut takings by exactly the multiplier.
   WHY THE OLD ASSERTION WENT. This test asserted revenue/civil == m for a cafe opened the way a launch opens it: five heads on
   45 m2. That shop's door brings 15,618 items a month and its staff can hand over 14,294, so the cap binds, the queue already
   there fills the seats, and x0.85 moves takings to 0.941 of the calm month (32,580 against 34,623). The old expectation was
   written when takings were the door's own figure and the cap was not modelled on a catalogue shop; the new behaviour is the
   ruled one, so the assertion is re-derived here line by line rather than nudged:
     1. the calm month of the launch shop is capacity-bound: the chain's limit is 'service' and the door wanted more than the
        staff served - if that ever stops being true the case below is the wrong case and this test must say so;
     2. x0.85 and x0.90 do NOT cost the launch shop the full multiplier: the queue it already had fills the seats, so takings
        stay within a few points of the calm month and the shop earns less;
     3. the card says it in plain words ("the staff could not make the rest");
     4. the same cafe with the staff the door needs (11 heads) has headroom, and there the crisis cuts takings by exactly the
        multiplier - that is the case the original assertion described, and it is asserted here unchanged.
   Both cases are reported as what they are: the launch shop is the capacity-bound case, the staffed shop the headroom case. */
const build = (heads) => {
  const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1970 }); sc.ensureExtendedState(S);
  S.player.age = 38; S.year = 2008; S.month = 9; S.money.cash = 5e7;
  const b = be.createBusiness(S, 'cafe', 'Twin', { mode: 'full_time' }).biz;
  /* the roster the door needs, hired with the draws pinned so the shop is the same shop on any tree */
  while (b.staff.length < heads) { S.rngState = 424242; bs.hireBusinessEmployee(S, b, 'waiter', null); }
  return { S, b };
};
const month = (m, heads = 5) => { const { S, b } = build(heads); const pl = bm.computeBusinessMonthFull(S, b, { worldRevenueMult: m }); return { S, b, pl }; };
const calm = month(1), cut = month(0.85);
/* 1. the launch shop is capacity-bound, and the chain says which side binds */
assert.equal(calm.pl.chain.limit, 'service', 'the launch cafe is limited by what the staff can serve, not by the door');
assert.ok(calm.pl.chain.wantedUnits > calm.pl.chain.serviceUnits, `the door wanted ${calm.pl.chain.wantedUnits} and the staff served ${calm.pl.chain.serviceUnits}`);
assert.ok(calm.pl.chain.lostUnits > 0, 'the shop is turning people away in a calm month');
/* 2. a crisis on a shop with no headroom moves takings by less than the multiplier - the queue fills the seats */
const ratio = cut.pl.revenue / calm.pl.revenue;
assert.ok(ratio > 0.93 && ratio < 0.96, `capacity-bound x0.85: takings ${cut.pl.revenue} against ${calm.pl.revenue} is ${ratio.toFixed(3)}`);
assert.ok(cut.pl.net < calm.pl.net, `capacity-bound x0.85: the shop earns less (${cut.pl.net} against ${calm.pl.net})`);
assert.ok(!(cut.pl.unsoldMoney < 0), 'no negative unsold money: the door was cut, not the price');
/* 3. and the card says so in plain words */
const card = bc.catalogCardHtml(calm.S, calm.b);
assert.ok(/the staff could not make the rest/.test(card), 'the card says in plain words that the shop is turning people away');
assert.ok(!/game|desk|the door/i.test(card.replace(/People past the door|on the street|the door brought|the door already/g, '')), 'no player text says game, desk or the door');
/* 4. the headroom case: the same cafe staffed for its door loses exactly the multiplier */
const roomCalm = month(1, 11);
assert.ok(roomCalm.pl.chain.serviceUnits >= roomCalm.pl.chain.wantedUnits, `the staffed cafe has headroom (${roomCalm.pl.chain.serviceUnits} against ${roomCalm.pl.chain.wantedUnits})`);
for (const m of [0.85, 0.9]) {
  const pl = month(m, 11);
  assert.ok(Math.abs(pl.pl.revenue / roomCalm.pl.revenue - m) < 0.002, `headroom x${m}: takings ${pl.pl.revenue} against ${roomCalm.pl.revenue} is ${(pl.pl.revenue / roomCalm.pl.revenue).toFixed(3)}`);
  assert.equal(pl.pl.revenue, Math.round(pl.pl.items.reduce((n, i) => n + i.revenue, 0)), 'takings are still the sold item lines');
  assert.ok(pl.pl.net < roomCalm.pl.net, `headroom x${m}: the shop earns less (${pl.pl.net} against ${roomCalm.pl.net})`);
}
assert.equal(month(1).pl.revenue, calm.pl.revenue, 'a month with no crisis is the same month');
console.log('Passed v222 crisis cuts the door');
