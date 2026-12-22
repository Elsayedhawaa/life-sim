import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as B from '../src/systems/businessEngine.js';
import * as D from '../src/systems/businessDecisions.js';

/* Weak12-A — business decisions depth. Audit of businessDecisions.js
   (Egypt 2012 probe, seed 11) found four genuine naive/wrong-money
   decisions, all fixed in that file:
   1. Services premium/value prices were a SECOND owner of positioning:
      a gym took the svc slice (+1,353/mo) AND the run-op premium (+9%
      again), with no repeat drift, and "balanced" cleared only the
      slice. They now set the one pricingDir switch weak10-B owns.
   2. Asset sales farmed capital: a logistics firm sold a vehicle for
      69,525 three times over with capitalInvested never moving, and a
      brokerage closed the same office for 8,870 repeatedly; buying a
      vehicle for 278,100 left capital untouched, so valuation never
      saw it. Purchases now raise capital, sales return it.
   3. "Hire more agents" hired nobody: 2,365 charged, staff stayed 6,
      and a 3-month cooldown under a 6-month slice stacked three
      concurrent +4,730 slices. It now hires one real agent at the
      quoted wage, one round at a time.
   4. A star/senior/agent lift outlived the person: hire, fire, keep
      the clients. The slice now ends when they leave the roster. */
function mk(type) {
  const S = createNewLifeState({ seed: 11, country: 'egy', birthYear: 1975, familyTier: 'wealthy', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2012; S.month = 6; S.player.age = 37; S.money.cash = 900000000; S.career.employed = false;
  const r = B.createBusiness(S, type, 'T', { mode: 'full_time', runBy: 'self' });
  assert.ok(r.ok, type + ' launches: ' + r.msg);
  return { S, biz: S.career.businesses.at(-1) };
}
const card = (S, biz, id) => D.decisionsForBusiness(S, biz).find(d => d.id === id);
const nextMonth = (S) => { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } };

/* 1. One owner for premium/value. */
{
  const { S, biz } = mk('gym');
  assert.equal(card(S, biz, 'svc_price_premium').effectText,
    'Charge more per service (modelled): up to +9% money taken in and +3% other costs while premium prices stand, and repeat customers drift away about 2 points a month. It stands until you change it, and it is the same premium positioning as the run-op, never a second lift on top of it.');
  const res = D.applyDecision(S, biz, 'svc_price_premium');
  assert.ok(res.ok, res.msg);
  assert.equal(biz.buffs.pricingDir, 1, 'the decision sets the one positioning switch');
  assert.equal(biz.pricingMode, 'premium');
  assert.equal((biz.decisionEffects || []).filter(e => e.decisionId === 'svc_price_premium').length, 0,
    'no second slice is created to stack on the run-op');
  assert.deepEqual(res.promisedNumbers, { revenueMult: 1.09, costMult: 1.03, repeatRateDeltaPerMonth: -0.02, pricingDir: 1 });
  assert.equal(card(S, biz, 'svc_price_premium').available, false, 'premium cannot be set twice');
  assert.equal(card(S, biz, 'svc_price_premium').lockReason, 'Prices are already premium.');
  /* Balanced really balances, including a legacy slice from an old save. */
  biz.decisionEffects.push({ kind: 'slice', decisionId: 'svc_price_value', label: 'Value prices', landsMonth: 0, monthsLeft: 6, monthlyRevenue: -999, monthlyCost: 0, monthlyRepeat: 0, revenueMult: null, repeatApplied: false, lastAppliedMonth: -9999, data: {} });
  const bal = D.applyDecision(S, biz, 'svc_price_balanced');
  assert.ok(bal.ok, bal.msg);
  assert.equal(biz.buffs.pricingDir, 0, 'balanced clears the positioning itself, not only a slice');
  assert.equal(biz.pricingMode, 'balanced');
  assert.equal(biz.decisionEffects.find(e => e.decisionId === 'svc_price_value').monthsLeft, 0, 'and ends the legacy slice');
  assert.equal(card(S, biz, 'svc_price_balanced').available, false);
  const val = D.applyDecision(S, biz, 'svc_price_value');
  assert.ok(val.ok, val.msg);
  assert.equal(biz.buffs.pricingDir, -1);
  assert.deepEqual(val.promisedNumbers, { revenueMult: 0.93, costMult: 0.97, repeatRateDeltaPerMonth: 0.01, pricingDir: -1 });
}

/* 2. Assets: buying raises capital, selling returns it, no re-sale. */
{
  const { S, biz } = mk('logistics');
  const cap0 = biz.capitalInvested, total0 = biz.totalCapitalIn ?? cap0;
  const buy = D.applyDecision(S, biz, 'prop_buy_vehicle');
  assert.ok(buy.ok, buy.msg);
  assert.equal(biz.capitalInvested, cap0 + buy.promisedNumbers.capitalDelta, 'the vehicle is part of what the business owns');
  assert.equal(biz.totalCapitalIn, total0 + buy.promisedNumbers.capitalDelta);
  biz.decisionEffects = [];
  const cap1 = biz.capitalInvested;
  const trim1 = D.applyDecision(S, biz, 'prop_fleet_trim');
  assert.ok(trim1.ok, trim1.msg);
  assert.equal(trim1.promisedNumbers.cashIn, Math.round(cap1 * 0.15));
  assert.equal(biz.capitalInvested, cap1 - trim1.promisedNumbers.cashIn, 'the sold vehicle leaves the capital');
  biz.decisionEffects = [];
  const trim2 = D.applyDecision(S, biz, 'prop_fleet_trim');
  assert.ok(trim2.promisedNumbers.cashIn < trim1.promisedNumbers.cashIn,
    `the same vehicle cannot be sold again at the same price (${trim2.promisedNumbers.cashIn} after ${trim1.promisedNumbers.cashIn})`);
}
{
  const { S, biz } = mk('prop_brokerage');
  const cap0 = biz.capitalInvested;
  const open = D.applyDecision(S, biz, 'agency_open_office');
  assert.ok(open.ok, open.msg);
  assert.equal(biz.capitalInvested, cap0 + open.promisedNumbers.capitalDelta, 'the new office setup is capital');
  const close1 = D.applyDecision(S, biz, 'agency_close_office');
  assert.ok(close1.ok, close1.msg);
  assert.equal(biz.capitalInvested, cap0 + open.promisedNumbers.capitalDelta - close1.promisedNumbers.cashIn);
  biz.decisionEffects = biz.decisionEffects.filter(e => e.decisionId !== 'agency_close_office');
  const close2 = D.applyDecision(S, biz, 'agency_close_office');
  assert.ok(close2.promisedNumbers.cashIn < close1.promisedNumbers.cashIn,
    `the same office cannot be closed again for the same cash (${close2.promisedNumbers.cashIn} after ${close1.promisedNumbers.cashIn})`);
}

/* 3. Hiring an agent hires an agent, at the quoted wage, once. */
{
  const { S, biz } = mk('prop_brokerage');
  const staff0 = biz.staff.length;
  const c = card(S, biz, 'agency_hire_agents');
  assert.equal(c.label, 'Hire another agent');
  const cash0 = S.money.cash;
  const res = D.applyDecision(S, biz, 'agency_hire_agents');
  assert.ok(res.ok, res.msg);
  assert.equal(biz.staff.length, staff0 + 1, 'a person joins the payroll');
  const agent = biz.staff.at(-1);
  assert.equal(agent.role, 'agent');
  assert.equal(agent.name, res.promisedNumbers.agentName);
  assert.equal(agent.wageLocal, res.promisedNumbers.agentWage, 'the wage in the monthly bill is the wage promised');
  assert.equal(c.cost, agent.wageLocal, 'the quoted starting cost is the charge');
  assert.equal(cash0 - S.money.cash, c.cost, 'quote equals charge');
  assert.match(c.effectText, /starting cost one month's wage, like any hire/);
  /* No stacking: three months on, the slice still runs and the card is shut. */
  nextMonth(S); nextMonth(S); nextMonth(S);
  const again = card(S, biz, 'agency_hire_agents');
  assert.equal(again.available, false, 'the lift cannot stack on itself');
  assert.equal(again.lockReason, 'The agent you hired is still settling in. One hiring round at a time.');
  assert.equal(biz.decisionEffects.filter(e => e.decisionId === 'agency_hire_agents').length, 1);
}

/* 4. The lift ends with the person (agent and star). */
{
  const { S, biz } = mk('prop_brokerage');
  const res = D.applyDecision(S, biz, 'agency_hire_agents');
  assert.ok(res.ok, res.msg);
  biz.staff = biz.staff.filter(e => e.name !== res.promisedNumbers.agentName);
  nextMonth(S);
  const eff = D.applyDecisionEffects(S, biz);
  assert.equal(eff.revenueDelta, 0, 'no agent, no extra money taken in');
  assert.ok(eff.notes.some(n => n === `More agents ended: ${res.promisedNumbers.agentName} no longer works at T, so the extra money taken in ends with them.`),
    'the ending is named in a whole sentence: ' + eff.notes.join(' | '));
  assert.equal(biz.decisionEffects.filter(e => e.decisionId === 'agency_hire_agents').length, 0);
}
{
  const { S, biz } = mk('travel_agency');
  const res = D.applyDecision(S, biz, 'svc_hire_star');
  assert.ok(res.ok, res.msg);
  nextMonth(S);
  const whileHere = D.applyDecisionEffects(S, biz);
  assert.ok(whileHere.revenueDelta > 0, 'the star brings money in while they stay: ' + whileHere.revenueDelta);
  biz.staff = biz.staff.filter(e => e.name !== res.promisedNumbers.starName);
  nextMonth(S);
  const after = D.applyDecisionEffects(S, biz);
  assert.equal(after.revenueDelta, 0, 'hire, fire, keep the clients no longer works');
  assert.ok(after.notes.some(n => n.startsWith('Star specialist ended: ')), after.notes.join(' | '));
}

console.log('weak12-a business decisions: pass');
