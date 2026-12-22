import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const sc = await import('../src/core/schema.js'); const be = await import('../src/systems/businessEngine.js'); const bm = await import('../src/systems/businessMonthly.js');
const bs = await import('../src/systems/businessStaff.js'); const bc = await import('../src/systems/businessCatalog.js');
/* v664 - THE CRISIS CUTS WHAT THE MARKET BRINGS; THE STAFF CAP IS THE HONEST LIMIT ON IT. Parent ruling, 4 Dec 2026: one rule for
   every trade - a shop takes the smaller of what the market brings (footfall here) and what its staff can serve; the crisis
   multiplier acts on the market side only; a binding cap is not a fault, but the card must say in plain words that the shop is
   turning people away, and where a shop has headroom the crisis must cut takings by exactly the multiplier.

   WHY THIS FILE WAS RESTATED (v834). It used to assert that a cafe opened the way a launch opens it - five heads on 45 m2 - was
   capacity-bound, with the door bringing 15,618 and the staff handing over 14,294. That premise died with the crew rule (v827-v829)
   and the launch-hire fix (v833): one head now serves far more than the old row said, so the same launch cafe serves 35,525 items
   against a door of 16,635, loses nothing, and its limit reads 'people'. Measured on this tree before restating, same fixture:
       launch cafe, 5 heads, 45 m2, calm month: limit people, door 16,635, service 35,525, lost 0, takings 40,958
       launch cafe at x0.85: door 14,140, service 35,525, lost 0, takings 34,816 (0.850 of the calm month)
       launch cafe at x0.90: takings 0.900 of the calm month
   So the launch shop is door-bound, not people-bound, and the ruled behaviour for a shop with headroom is what it now shows: the
   crisis cuts takings by exactly the multiplier. That is asserted here in place of the old capacity-bound case.
   The capacity-bound case is still covered, by a shop that is genuinely turning people away: a restaurant on the same 45 m2 with
   the same five heads, where the door brings 7,113, the seats take 6,250 and the staff serve 6,019 - the staff bind, and 231
   items are turned away in a calm month. At x0.85 and x0.90 the door still brings more than the seats take (what it sells stays
   at the seat figure, 6,250), so the seats absorb the cut before the crisis reaches the till and takings hold at 45,090. At x0.7
   the door falls below the seats (5,535) and takings do fall, to 41,523: the crisis does reach this shop, it just has a queue in
   front of it. Both are asserted as measured, and the card sentence about turning people away is asserted there, where it is true.
   Nothing was nudged to make either case pass; the numbers above are the game's own. */
const build = (type, heads) => {
  const S = sc.createNewLifeState({ country: 'usa', seed: 7, birthYear: 1970 }); sc.ensureExtendedState(S);
  S.player.age = 38; S.year = 2008; S.month = 9; S.money.cash = 5e7;
  const b = be.createBusiness(S, type, 'Twin', { mode: 'full_time' }).biz;
  /* the roster the door needs, hired with the draws pinned so the shop is the same shop on any tree */
  while (b.staff.length < heads) { S.rngState = 424242; bs.hireBusinessEmployee(S, b, type === 'restaurant' ? 'chef' : 'barista', null) /* margin rules: launch crew is 4 chefs now; top up with the trade's own role, a waiter makes the shelf bind before the staff */; }
  /* Weak2 repin: crisis fixture is a settled shop; age past opening ramp and restock. */
  b.foundedYear -= 2; if (b.premises) b.premises.rentedYear = (b.premises.rentedYear ?? S.year) - 2;
  if (b.shelf) for (const k of Object.keys(b.shelf)) b.shelf[k] *= 2;
  return { S, b };
};
const month = (type, m, heads = 5) => { const { S, b } = build(type, heads); const pl = bm.computeBusinessMonthFull(S, b, { worldRevenueMult: m }); return { S, b, pl }; };
/* 1. THE LAUNCH CAFE IS DOOR-BOUND, AND THE CHAIN SAYS SO. The cap that binds is the market, not the staff, and nothing is lost. */
const cafeCalm = month('cafe', 1), cafeCut = month('cafe', 0.85), cafeCut10 = month('cafe', 0.9);
assert.equal(cafeCalm.pl.chain.limit, 'people', 'the launch cafe is limited by the door, not by what the staff can serve');
assert.ok(cafeCalm.pl.chain.serviceUnits > cafeCalm.pl.chain.wantedUnits, `the staff serve more than the door brings: ${cafeCalm.pl.chain.serviceUnits} against ${cafeCalm.pl.chain.wantedUnits}`);
assert.equal(cafeCalm.pl.chain.lostUnits, 0, 'a calm month at the launch cafe turns nobody away');
/* 2. with headroom the crisis cuts takings by exactly the multiplier, at both settings */
for (const [m, run] of [[0.85, cafeCut], [0.9, cafeCut10]]) {
  const ratio = run.pl.revenue / cafeCalm.pl.revenue;
  assert.ok(Math.abs(ratio - m) < 0.002, `door-bound x${m}: takings ${run.pl.revenue} against ${cafeCalm.pl.revenue} is ${ratio.toFixed(3)}`);
  assert.ok(run.pl.net < cafeCalm.pl.net, `door-bound x${m}: the shop earns less (${run.pl.net} against ${cafeCalm.pl.net})`);
  assert.ok(!(run.pl.unsoldMoney < 0), 'no negative unsold money: the door was cut, not the price');
}
assert.equal(month('cafe', 1).pl.revenue, cafeCalm.pl.revenue, 'a month with no crisis is the same month');
/* 3. THE SHOP THAT IS TURNING PEOPLE AWAY: the restaurant, where the staff bind before the seats and the door is bigger than both */
const restCalm = month('restaurant', 1), restCut = month('restaurant', 0.85), restCut10 = month('restaurant', 0.9);
assert.equal(restCalm.pl.chain.limit, 'service', 'the restaurant is limited by what its staff can serve');
assert.ok(restCalm.pl.chain.wantedUnits > restCalm.pl.chain.serviceUnits, `the door wanted ${restCalm.pl.chain.wantedUnits} and the staff served ${restCalm.pl.chain.serviceUnits}`);
assert.ok(restCalm.pl.chain.lostUnits > 0, 'the restaurant is turning people away in a calm month');
/* the crisis cuts the door, and the seats it already had still fill, so the till does not move - measured, not assumed */
for (const [m, run] of [[0.85, restCut], [0.9, restCut10]]) {
  assert.equal(run.pl.chain.wantedUnits, restCalm.pl.chain.wantedUnits, `capacity-bound x${m}: what it sells is still what its seats take (${run.pl.chain.wantedUnits})`);
  assert.equal(run.pl.revenue, restCalm.pl.revenue, `capacity-bound x${m}: the seats absorb the cut, so takings hold at ${restCalm.pl.revenue}`);
  assert.ok(!(run.pl.unsoldMoney < 0), 'no negative unsold money on the capacity-bound shop either');
}
/* and the same shop does feel a crisis big enough to empty its queue: at x0.7 the door falls below the seats */
const restDeep = month('restaurant', 0.7);
assert.ok(restDeep.pl.chain.wantedUnits < restCalm.pl.chain.wantedUnits, `at x0.7 the door is the binding limit again (${restDeep.pl.chain.wantedUnits} against ${restCalm.pl.chain.wantedUnits})`);
assert.ok(restDeep.pl.revenue < restCalm.pl.revenue, `at x0.7 takings do fall (${restDeep.pl.revenue} against ${restCalm.pl.revenue})`);
/* 4. and the card says so in plain words, on the shop that is turning people away */
const card = bc.catalogCardHtml(restCalm.S, restCalm.b);
assert.ok(/the staff could not make the rest/.test(card), 'the card says in plain words that the shop is turning people away');
assert.ok(!/game|desk|the door/i.test(card.replace(/People past the door|on the street|the door brought|the door already/g, '')), 'no player text says game, desk or the door');
const cafeCard = bc.catalogCardHtml(cafeCalm.S, cafeCalm.b);
assert.ok(!/the staff could not make the rest/.test(cafeCard), 'the launch cafe turns nobody away, so its card does not claim it does');
console.log('Passed v222 crisis cuts the door: door-bound launch cafe takes the full multiplier, the seat-and-staff-bound restaurant absorbs it and says so on its card');
