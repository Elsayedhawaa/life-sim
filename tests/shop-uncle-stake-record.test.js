// The stake and what the uncle remembers ride his one person record.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { ALL_RANDOM_LIFE_EVENTS, resolveEventCtx } from '../src/systems/eventEngine.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

const byId = (id) => ALL_RANDOM_LIFE_EVENTS.find((e) => e.id === id);
function life() {
  const S = createNewLifeState({ country: 'egy', seed: 7 });
  ensureExtendedState(S);
  S.player.age = 35; S.year = 2026; S.month = 3; S.money.cash = 1e7;
  return S;
}
const uncles = (S) => Object.values(S.people).filter((p) => p.role === 'uncle');

// Invest: the amount and currency are on the record, he remembers it, and
// his card says what you put in and that it is still there.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  sc.choices[0].effect(S);
  const uncle = uncles(S)[0];
  assert.ok(S.extendedKin.shopUncle.amount > 0, 'stake amount recorded');
  assert.equal(S.extendedKin.shopUncle.country, 'egy', 'stake currency recorded');
  assert.ok(uncle.rel.memories.some((m) => m.kind === 'helped_money' && /into his shop/.test(m.summary)), 'he remembers the investment');
  const html = renderPeopleTabHtml(S);
  assert.ok(html.includes('into his shop in 2026'), 'stake line on his card');
  assert.ok(html.includes('still in the shop'), 'open stake said plainly');
  assert.ok(html.includes(`What ${uncle.firstName} remembers`), 'memory list on his card');
}

// Refusal is remembered and read back in a later pitch.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  const sc = ev.build(S, resolveEventCtx(S, ev));
  sc.choices[2].effect(S);
  const uncle = uncles(S)[0];
  assert.ok(uncle.rel.memories.some((m) => m.kind === 'refused_help' && /said no to his shop/.test(m.summary)), 'he remembers the no');
  assert.ok(renderPeopleTabHtml(S).includes(uncle.fullName), 'refused uncle still in People');
  const again = ev.build(S, resolveEventCtx(S, ev));
  assert.ok(again.text.includes('has not forgotten that you turned him down'), 'later pitch reads his memory');
  assert.equal(uncles(S).length, 1, 'still one uncle');
}

// The follow-up settles the stake on his record and in his memory.
{
  const S = life();
  const ev = byId('ev_family_uncle_investment');
  ev.build(S, resolveEventCtx(S, ev)).choices[0].effect(S);
  const uncle = uncles(S)[0];
  const amount = S.extendedKin.shopUncle.amount;
  S.eventOutcomes = { ev_family_uncle_investment: { cashDelta: -amount } };
  const l2 = byId('ev_family_uncle_investment_l2');
  const sc = l2.build(S, resolveEventCtx(S, l2));
  assert.ok(sc.text.includes(uncle.firstName), 'follow-up names the same man');
  sc.choices[sc.choices.length - 1].effect(S); // ride, or stand by him
  assert.ok(uncle.rel.memories.length >= 2, 'follow-up choice remembered');
  if (S.extendedKin.shopUncle.outcome) {
    assert.ok(renderPeopleTabHtml(S).includes(S.extendedKin.shopUncle.outcome), 'outcome on his card');
  }
}

console.log('PASS shop-uncle-stake-record');
