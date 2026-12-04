import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { BUSINESS_EVENTS, bigClientOffer, BIG_CLIENT } from '../src/data/eventsBusiness.js';

/* v643 - the big client (the roll is chance(S,.6), which varies with the seed: a fixed-seed fixture once made it look dead, so the test below varies the seed): the card names the business that passed the gate and can take the volume, the promise is the settled
   takings difference of the month, and Negotiate does not strictly beat Sign or lose to it. Constants are design estimates. */
const ev = BUSINESS_EVENTS.find(e => e.id === 'ev_biz_big_client');
function scene(types, seed = 771) {
  const S = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 5e8; S.city = 'Alexandria';
  for (const t of types) createBusiness(S, t, t + ' shop', { mode: 'full_time' });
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
  let hits = 0;
  for (let i = 1; i <= 100; i++) { const T = scene(['cafe'], i); const k = T.money.cash; ev.build(T, {}).choices[1].effect(T); if (T.money.cash > k) hits++; }
  assert.ok(hits > 35 && hits < 85, 'hit rate ' + hits);
}
console.log('v643 ok');
