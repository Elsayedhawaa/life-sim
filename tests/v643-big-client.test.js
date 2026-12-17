import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, findVentureRow, evaluateBusinessLaunch } from '../src/systems/businessEngine.js';
import { managerShortlist } from '../src/systems/businessManager.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { BUSINESS_EVENTS, bigClientOffer, BIG_CLIENT } from '../src/data/eventsBusiness.js';

/* v643 - the big client (the roll is chance(S,.6), which varies with the seed: a fixed-seed fixture once made it look dead, so the test below varies the seed): the card names the business that passed the gate and can take the volume, the promise is the settled
   takings difference of the month, and Negotiate does not strictly beat Sign or lose to it. Constants are design estimates. */
const ev = BUSINESS_EVENTS.find(e => e.id === 'ev_biz_big_client');
/* v836 - THE SHOP OPENS STOCKED TO ITS TRADE, SO THE OFFER WAITS FOR A MONTH WITH ROOM. A launch used to open with about
   half again more stock than it could sell, so a standing client in the opening month had somewhere to go. From v836 the
   opening shelf is 32 days of what the shop can serve, and the fixture therefore trades one month before it asks: the
   shop's own standing order puts thirty days of trade back on the shelf at the rate it could serve, and only then does the
   month have room for a client. Measured on this fixture (cafe, Egypt, launch crew, seed 771): month one the shop sells its
   whole shelf, 4,578 of 5,390, and a standing client adds nothing, so no card fires; month two the offer fires, promises
   15,903 and the month settles 15,903 more (190,541 -> 206,444, net 41,264 -> 50,128); month three the shelf is short again
   and no card fires; month four it promises 23,678 and settles 23,678. The mechanic is delayed by a month, not dead. */
function scene(types, seed = 771, traded = 1) {
  const S = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 5e8; S.city = 'Alexandria';
  for (const t of types) { const bp = findVentureRow(S, t), ev = evaluateBusinessLaunch(S, bp);
    const r = createBusiness(S, t, t + ' shop', { mode: 'full_time', runBy: 'manager', manager: managerShortlist(S, { country: S.country, monthlyRev: ev.revLocal, capitalInvested: ev.capitalLocal, staff: [], mode: 'full_time', manager: null, typeId: t })[0] });
    assert.ok(r.ok, r.msg); }
  for (let m = 0; m < traded; m++) {
    for (const b of S.career.businesses) b.repeatRate = 0.62;
    S.month++;
    for (const b of S.career.businesses) computeBusinessMonthFull(S, b);
  }
  for (const b of S.career.businesses) b.repeatRate = 0.62;
  return S;
}
const settled = (S, id) => { S.month++; return computeBusinessMonthFull(S, S.career.businesses.find(b => b.id === id)).revenue; };

{ // the card names the offered business, whichever order the businesses were opened in
  for (const order of [['cafe', 'gym'], ['gym', 'cafe']]) {
    const S = scene(order); const o = bigClientOffer(S); const card = ev.build(S, {});
    assert.ok(o && card.title.includes(o.biz.name), 'title names the offered business');
    assert.ok(!card.title.includes('gym'), 'a business that cannot take the volume is not named');
  }
}
{ // the card says how long, from the constant
  const S = scene(['cafe']); const card = ev.build(S, {});
  assert.ok(card.text.includes(BIG_CLIENT.termMonths + ' months') && card.choices[0].label.includes(BIG_CLIENT.termMonths + ' months') && card.choices[1].label.includes(BIG_CLIENT.termMonths + ' months'));
}
{ // promise = settled takings delta
  const S = scene(['cafe']); const id = S.career.businesses[0].id; const o = bigClientOffer(S);
  const base = settled(scene(['cafe']), id);
  const T = scene(['cafe']); ev.build(T, {}).choices[0].effect(T); T.career.businesses[0].repeatRate = 0.62;
  assert.equal(Math.round(settled(T, id) - base), o.signTakings);
}
{ // a shop that adds nothing is not offered, and the engine gets no card
  const S = scene(['gym']); assert.equal(bigClientOffer(S), null); assert.equal(ev.build(S, {}), null);
}
{ // neither choice strictly beats the other over the term
  const o = bigClientOffer(scene(['cafe'])); const n = BIG_CLIENT.termMonths;
  const sign = n * o.signTakings, negWin = o.fee + n * o.negotiateTakings, negLose = 0;
  assert.ok(negWin > sign && negLose < sign);
}
{ // the roll varies with the seed
  /* v836 - A SHOP THAT OPENS STOCKED TO ITS TRADE HAS TO HAVE ROOM BEFORE IT CAN BE OFFERED A CLIENT, and whether it has
     room in its first traded month depends on the seed (the month's own variance and demand), so the fixture trades until
     an offer exists rather than assuming the opening month has room. Measured over seeds 1..100 on this fixture: 62 are
     offered in the first traded month, 30 in the second, 8 in the third, and none needs more than three. What is measured
     here is the Negotiate roll, which is unchanged: it still varies with the seed. */
  let hits = 0;
  for (let i = 1; i <= 100; i++) {
    let T = null;
    for (let m = 1; m <= 6 && !T; m++) { const C = scene(['cafe'], i, m); if (bigClientOffer(C)) T = C; }
    assert.ok(T, 'seed ' + i + ' is offered a client within six traded months');
    const k = T.money.cash; ev.build(T, {}).choices[1].effect(T); if (T.money.cash > k) hits++;
  }
  assert.ok(hits > 35 && hits < 85, 'hit rate ' + hits);
}
console.log('v643 ok');
