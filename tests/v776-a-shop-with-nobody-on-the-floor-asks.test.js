import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as D from '../src/systems/businessDecisions.js';
import { computeBusinessMonthFull } from '../src/systems/businessMonthly.js';
import { hireBusinessEmployee } from '../src/systems/businessStaff.js';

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

/* FOUR: THE OWNER'S MINUTES ARE CAPACITY, AND ON A SHOP WHERE HANDS BIND THEY DOUBLE THE TRADE (parent, 6 Dec 2026). His own Cairo
   shop through the game's own loader, with the team and the legacy headcount cleared so nobody is on the floor, settled three ways:
   nobody, him behind the counter full time, and him with one employee. The limit on his month reads "service" - the counter is what
   stops the trade, not the street - so this is exactly the shop where minutes are worth money: 0, then 7,511, then 14,992 with a
   second pair of hands. This is the assertion that failed before v777, when a shop in a country he was standing in got none of his
   hours because two shops abroad had silently consumed them.
   THE LEGACY HEADCOUNT GOES WITH THE TEAM. Clearing biz.staff alone leaves biz.employees at 11 and the next month re-seeds the shop
   from that number, so the month reads eleven employees wearing the owner's name. Measured, not assumed. */
{
  const { openSave, closeScene } = await import('./fixtures/v676o-his-save.mjs');
  const settle = (extraRole) => {
    const S = openSave(); closeScene(S);
    const biz = S.career.businesses.find(b => b.id === 'biz_1897');
    biz.staff = []; biz.manager = null; biz.employees = 0;
    biz.lastPL = { year: S.year, month: S.month - 1 || 12, revenue: 0, costs: 0, rent: 0, profit: 0 };
    assert.ok(D.applyDecision(S, biz, 'counter_owner').ok, 'taking the counter goes through');
    if (extraRole) assert.ok(hireBusinessEmployee(S, biz, extraRole, null).ok, 'the employee is hired');
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    return { biz, month: computeBusinessMonthFull(S, biz) };
  };
  const empty = (() => {
    const S = openSave(); closeScene(S);
    const biz = S.career.businesses.find(b => b.id === 'biz_1897');
    biz.staff = []; biz.manager = null; biz.employees = 0;
    biz.lastPL = { year: S.year, month: S.month - 1 || 12, revenue: 0, costs: 0, rent: 0, profit: 0 };
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    return computeBusinessMonthFull(S, biz);
  })();
  const own = settle(null);
  const both = settle('chef');
  assert.equal(Math.round(empty.revenue), 0, 'with nobody on the floor the shop takes nothing: ' + Math.round(empty.revenue));
  assert.ok(Number(own.month.revenue) > 0, 'the owner behind the counter serves customers: ' + Math.round(own.month.revenue));
  assert.equal(own.month.doorLimit && own.month.doorLimit.limit, 'service',
    'and on this shop the counter is the limit, not the street: ' + (own.month.doorLimit && own.month.doorLimit.limit));
  assert.ok(Number(both.month.revenue) > Number(own.month.revenue) * 1.5,
    'his minutes are capacity, so a second pair of hands nearly doubles the trade (' + Math.round(own.month.revenue) + ' alone, ' +
    Math.round(both.month.revenue) + ' with one employee)');
  assert.equal(Math.round(own.month.wages || 0), 0, 'and his own hours cost no wage');
}

/* FIVE: a shop abroad shows the card and says why he cannot take it. His hours do not cross a border, and a missing option with no
   reason is how a player concludes the game is broken rather than the situation. */
{
  const { S, biz } = emptyShop('gbr');
  S.country = 'egy';
  biz.staff = []; biz.manager = null;
  biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 1870, rent: 315, profit: -1870 };
  const card = offered(S, biz).find(c => c.id === 'counter_owner');
  assert.ok(card, 'the card is shown for a shop abroad rather than hidden');
  assert.equal(card.available, false, 'and it cannot be taken from another country');
  assert.match(card.effectText, /hours do not cross a border/, 'and it says why: ' + card.effectText);
}
/* SIX: WHERE HANDS ARE NOT THE LIMIT, THE WAGE IS THE WHOLE DIFFERENCE (parent, 6 Dec 2026). The same Cairo shop, owner-run full
   time against one employee: the takings barely move, because forty hours of the owner and forty hours of an employee are the same
   forty hours on the floor, and what separates the months is that his cost nothing and the employee's cost 7,000 - against 7,477 of
   takings, so one employee eats almost the whole door before the rent is paid. That is why the owner-run month is +1,514 and the
   employed month -6,806, and it is why the British refusal is honest rather than arbitrary: his hours are the cheap ones, and they
   are the ones that cannot cross a border.
   THE SECOND LIMIT, ON A SHOP TOO SMALL FOR HANDS TO MATTER: the fresh launch takes 6,162 either way, and its limit reads "stock",
   so the shelf is what stops it. That is the case a profit-only assertion would pass on while the owner supplied no capacity at all. */
{
  const own = emptyShop('egy');
  own.biz.staff = []; own.biz.manager = null; own.biz.employees = 0;
  own.biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 11528, rent: 3195, profit: -11528 };
  assert.ok(D.applyDecision(own.S, own.biz, 'counter_owner').ok, 'the counter is taken');
  own.S.month = (own.S.month % 12) + 1; if (own.S.month === 1) own.S.year++;
  const ownMonth = computeBusinessMonthFull(own.S, own.biz);

  const hire = emptyShop('egy');
  hire.biz.staff = []; hire.biz.manager = null; hire.biz.employees = 0;
  hire.biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 11528, rent: 3195, profit: -11528 };
  assert.ok(D.applyDecision(hire.S, hire.biz, 'counter_hire').ok, 'the hire is made');
  hire.S.month = (hire.S.month % 12) + 1; if (hire.S.month === 1) hire.S.year++;
  const hireMonth = computeBusinessMonthFull(hire.S, hire.biz);

  /* v805 - THIS ASSERTION ENCODED THE PRE-v803 SHELF AND IS MOVED, NOT DELETED. It read "forty owner hours and forty employee
     hours are the same forty hours on a shop the shelf limits", which was true only because the shelf bound both months to the
     same 2,505 units: the shop opened with 2,951 units and both months sold exactly 2,505 and both read limit "stock". v803
     sizes the opening shelf off the rota's own month, so a shop opens with 5,531 units and the shelf no longer stops it; the
     hours behind the counter are what separate the two months, and they are not the same hours. What is asserted now is what
     the block was really about: both months trade, and neither is stopped by the shelf. The gap between them is NOT explained
     here and is under the parent's ruling of 6 Dec 2026 - the hired month takes 3,220 against the owner's 4,451 because the
     part-time owner cut (businessEngine.js:2566, partTimeOwnerRun = mode part_time && !manager) still applies to a shop with
     somebody on the floor, so hiring costs a wage and cuts the door by 40 per cent on top. */
  assert.ok(Number(ownMonth.revenue) > 0 && Number(hireMonth.revenue) > 0,
    'both months trade (' + Math.round(ownMonth.revenue) + ' against ' + Math.round(hireMonth.revenue) + ')');
  assert.notEqual(ownMonth.doorLimit && ownMonth.doorLimit.limit, 'stock',
    'a shop that opens with a shelf sized to its own rota is not stopped by the shelf (limit ' +
    (ownMonth.doorLimit && ownMonth.doorLimit.limit) + ')');
  assert.equal(Math.round(ownMonth.wages || 0), 0, 'the owner\'s hours cost no wage');
  assert.ok(Number(hireMonth.wages) > 0, 'the employee\'s cost one: ' + Math.round(hireMonth.wages || 0));
  assert.notEqual(Math.round(ownMonth.profit), Math.round(hireMonth.profit),
    'so the two months differ on the wage alone (' + Math.round(ownMonth.profit) + ' against ' + Math.round(hireMonth.profit) + ')');
  assert.ok(Number(ownMonth.costs) < Number(hireMonth.costs),
    'the owner-run month costs less (' + Math.round(ownMonth.costs) + ' against ' + Math.round(hireMonth.costs) + ')');
}

console.log('ok v776 a shop with nobody on the floor asks');

/* FOUR: THE OWNER'S MINUTES ARE CAPACITY, AND ON A SHOP WHERE HANDS BIND THEY DOUBLE THE TRADE (parent, 6 Dec 2026). His own Cairo
   shop through the game's own loader, with the team and the legacy headcount cleared so nobody is on the floor, settled three ways:
   nobody, him behind the counter full time, and him with one employee. The limit on his month reads "service" - the counter is what
   stops the trade, not the street - so this is exactly the shop where minutes are worth money: 0, then 7,511, then 14,992 with a
   second pair of hands. This is the assertion that failed before v777, when a shop in a country he was standing in got none of his
   hours because two shops abroad had silently consumed them.
   THE LEGACY HEADCOUNT GOES WITH THE TEAM. Clearing biz.staff alone leaves biz.employees at 11 and the next month re-seeds the shop
   from that number, so the month reads eleven employees wearing the owner's name. Measured, not assumed. */
{
  const { openSave, closeScene } = await import('./fixtures/v676o-his-save.mjs');
  const settle = (extraRole) => {
    const S = openSave(); closeScene(S);
    const biz = S.career.businesses.find(b => b.id === 'biz_1897');
    biz.staff = []; biz.manager = null; biz.employees = 0;
    biz.lastPL = { year: S.year, month: S.month - 1 || 12, revenue: 0, costs: 0, rent: 0, profit: 0 };
    assert.ok(D.applyDecision(S, biz, 'counter_owner').ok, 'taking the counter goes through');
    if (extraRole) assert.ok(hireBusinessEmployee(S, biz, extraRole, null).ok, 'the employee is hired');
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    return { biz, month: computeBusinessMonthFull(S, biz) };
  };
  const empty = (() => {
    const S = openSave(); closeScene(S);
    const biz = S.career.businesses.find(b => b.id === 'biz_1897');
    biz.staff = []; biz.manager = null; biz.employees = 0;
    biz.lastPL = { year: S.year, month: S.month - 1 || 12, revenue: 0, costs: 0, rent: 0, profit: 0 };
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    return computeBusinessMonthFull(S, biz);
  })();
  const own = settle(null);
  const both = settle('chef');
  assert.equal(Math.round(empty.revenue), 0, 'with nobody on the floor the shop takes nothing: ' + Math.round(empty.revenue));
  assert.ok(Number(own.month.revenue) > 0, 'the owner behind the counter serves customers: ' + Math.round(own.month.revenue));
  assert.equal(own.month.doorLimit && own.month.doorLimit.limit, 'service',
    'and on this shop the counter is the limit, not the street: ' + (own.month.doorLimit && own.month.doorLimit.limit));
  assert.ok(Number(both.month.revenue) > Number(own.month.revenue) * 1.5,
    'his minutes are capacity, so a second pair of hands nearly doubles the trade (' + Math.round(own.month.revenue) + ' alone, ' +
    Math.round(both.month.revenue) + ' with one employee)');
  assert.equal(Math.round(own.month.wages || 0), 0, 'and his own hours cost no wage');
}

/* FIVE: a shop abroad shows the card and says why he cannot take it. His hours do not cross a border, and a missing option with no
   reason is how a player concludes the game is broken rather than the situation. */
{
  const { S, biz } = emptyShop('gbr');
  S.country = 'egy';
  biz.staff = []; biz.manager = null;
  biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 1870, rent: 315, profit: -1870 };
  const card = offered(S, biz).find(c => c.id === 'counter_owner');
  assert.ok(card, 'the card is shown for a shop abroad rather than hidden');
  assert.equal(card.available, false, 'and it cannot be taken from another country');
  assert.match(card.effectText, /hours do not cross a border/, 'and it says why: ' + card.effectText);
}
/* SIX: THE WAGE IS THE DIFFERENCE ON A SHOP TOO SMALL FOR HANDS TO BIND (parent, 6 Dec 2026). On a shop this size the door limits
   trade, so a second pair of hands serves nobody extra and the takings can coincide; what still separates the two months is the wage,
   and that is what makes the British refusal honest rather than arbitrary - his own hours cost nothing, an employee's cost a wage. */
{
  const { S, biz } = emptyShop('egy');
  biz.staff = []; biz.manager = null; biz.employees = 0;
  biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 11528, rent: 3195, profit: -11528 };
  assert.ok(D.applyDecision(S, biz, 'counter_owner').ok, 'the counter is taken');
  S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
  const ownMonth = computeBusinessMonthFull(S, biz);

  const h = emptyShop('egy');
  h.biz.staff = []; h.biz.manager = null; h.biz.employees = 0;
  h.biz.lastPL = { year: 1998, month: 7, revenue: 0, costs: 11528, rent: 3195, profit: -11528 };
  assert.ok(D.applyDecision(h.S, h.biz, 'counter_hire').ok, 'the hire is made');
  h.S.month = (h.S.month % 12) + 1; if (h.S.month === 1) h.S.year++;
  const hireMonth = computeBusinessMonthFull(h.S, h.biz);

  assert.notEqual(Math.round(ownMonth.profit), Math.round(hireMonth.profit),
    'the owner on the floor is a real person with a real cost, so his month differs from an employee\'s (' +
    Math.round(ownMonth.profit) + ' against ' + Math.round(hireMonth.profit) + ')');
  assert.ok(Number(ownMonth.costs) < Number(hireMonth.costs),
    'and the difference is the wage: the owner\'s hours cost none (' + Math.round(ownMonth.costs) + ' against ' + Math.round(hireMonth.costs) + ')');
}

console.log('ok v776 a shop with nobody on the floor asks (owner)');
