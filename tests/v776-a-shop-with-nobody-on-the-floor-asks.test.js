import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as D from '../src/systems/businessDecisions.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';

/* v776 - A SHOP WITH NOBODY ON THE FLOOR MUST ASK HIM A QUESTION.
   A catalogue shop's item lines are bounded by the people on the floor: with no staff and the owner's hours committed elsewhere,
   every line comes back bound "people" and sells nothing, while the shop keeps paying rent and its named overhead lines. Elsayed's
   Edinburgh shop did that for seventeen months - revenue 0, costs 1,870 a month - and nothing ever asked him anything. These three
   assertions are the contract: such a shop is offered the ways out, a shop that is trading is not, and the hire actually restores
   trade rather than promising it. */
function emptyShop(country = 'gbr', typeId = 'roastery_chain') {
  const S = createNewLifeState({ country, seed: 5, familyTier: 'wealthy', birthYear: 1965 });
  ensureExtendedState(S);
  S.player.age = 30; S.year = 1998; S.month = 8; S.money.cash = 1e9;
  B.createBusiness(S, typeId, 'T', { runBy: 'self', mode: 'part_time' });
  const biz = S.career.businesses.at(-1);
  return { S, biz };
}
const offered = (S, biz) => D.decisionsForBusiness(S, biz).filter(d => String(d.id).startsWith('counter_'));

/* ONE: a trading shop is not asked. A shop with people on the floor gets no counter card at all, so a player is never offered
   "close it" about a shop that is working. */
{
  const { S, biz } = emptyShop();
  const month = computeBusinessMonthFull(S, biz);
  biz.lastPL = month;
  assert.ok((biz.staff || []).length > 0, 'a shop launched under the current rules opens with people on the floor');
  const cards = offered(S, biz);
  assert.ok(cards.length > 0, 'the counter cards exist on the trade');
  for (const c of cards) assert.equal(c.available, false, c.id + ' must not be offered about a shop that is trading');
}

/* TWO: a shop that took nothing with nobody on the floor is offered both ways out, and the card says plainly what is happening. */
{
  const { S, biz } = emptyShop();
  biz.staff = [];
  biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 1870, rent: 315, profit: -1870 };
  const cards = offered(S, biz);
  const hire = cards.find(c => c.id === 'counter_hire'), close = cards.find(c => c.id === 'counter_close');
  assert.ok(hire && hire.available, 'a shop that took nothing with nobody on the floor offers a hire');
  assert.ok(close && close.available, 'and offers closing it');
  assert.match(hire.effectText, /billing you while it serves no customer/,
    'the card says plainly that the shop is billing him with nobody serving: ' + hire.effectText);
  assert.match(hire.effectText, /On the month it would settle/, 'the hire quotes the month it would actually settle, not a promise');
  assert.match(close.effectText, /fit-out is worth/, 'the closure shows what the fit-out is worth');
}

/* THREE: the hire is a real hire and the shop trades again. The preview said what it would take; the month has to agree with it. */
{
  const { S, biz } = emptyShop();
  biz.staff = [];
  biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 1870, rent: 315, profit: -1870 };
  const card = offered(S, biz).find(c => c.id === 'counter_hire');
  const quoted = Number((card.effectText.match(/takes about ([\d,]+)/) || [])[1]?.replace(/,/g, '') || 0);
  const res = D.applyDecision(S, biz, 'counter_hire');
  assert.ok(res.ok, 'the hire goes through: ' + res.msg);
  assert.equal((biz.staff || []).length, 1, 'a person is on the payroll afterwards');
  assert.ok(offered(S, biz).every(c => c.available === false), 'and the question is gone once somebody is on the floor');
  S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
  const pl = computeBusinessMonthFull(S, biz);
  assert.ok(Number(pl.revenue) > 0, 'the shop serves customers again: ' + Math.round(pl.revenue));
  assert.ok(Math.abs(Math.round(pl.revenue) - quoted) <= Math.max(60, quoted * 0.25),
    'the month it settles is the month the card quoted (' + Math.round(pl.revenue) + ' against ' + quoted + ')');
}
console.log('ok v776 a shop with nobody on the floor asks');
