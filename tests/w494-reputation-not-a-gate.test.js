/* w494 — reputation is information, never a key.
   Elsayed's rule: nothing may be gated behind a reputation number. It stays visible, and it may tilt a bid a
   little, but it can never stop a player doing something. This test walks every place reputation used to decide
   whether an action was allowed, and proves the action goes through with reputation at zero: the tender board, a
   bid, starting a company, hiring and forming a crew, buying gear, and renting a bigger base. It also guards the
   copy, so no screen can promise a reputation requirement that no longer exists. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness, evaluateBusinessLaunch, findVentureRow } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import {
  rollTenders, bidTender, bidOdds, ensureConstruction, moveIntoCompany, hireSiteStaff, formCrew,
  buySiteGear, tenderRequirement, TENDER_SCOPES, siteBase, gearCoverage, accountBalance
} from '../src/systems/companyConstruction.js';

function fresh() {
  const S = createNewLifeState({ country: 'egy', seed: 494 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  S.reputation = 0;
  return S;
}

/* ---- starting a company: no standing required ---- */
const S = fresh();
const venture = findVentureRow(S, 'retail_shop');
const launch = evaluateBusinessLaunch(S, venture);
assert.equal(S.reputation, 0);
assert.ok(!launch.locks.some(l => /reputation/i.test(l)), 'the launch screen locks nothing behind reputation');
assert.equal(launch.ok, true, 'a player with no standing at all can still register a company');

/* ---- the tender board: every size of job, whatever the company's standing ---- */
const b = createBusiness(S, 'enterprise_construction', 'Cold Start Contracting', { mode: 'full_time' }).biz;
companyAction(S, b, 'niche', '0');
b.enterprise.stage = 'trading';
const c = ensureConstruction(S, b);
c.reputation = 0;
moveIntoCompany(S, b, 40e6);
const boardAtZero = rollTenders(S, b).map(t => t.scope).sort();
c.tenderMonth = null; /* deal the board again, this time with the best standing the game allows */
c.reputation = 100;
const boardAtHundred = rollTenders(S, b).map(t => t.scope).sort();
assert.deepEqual(boardAtZero, boardAtHundred, 'the same jobs are open to a company with no standing and one with a hundred');
assert.deepEqual(boardAtZero, TENDER_SCOPES.map(s => s.id).sort(), 'and that is the whole board, not a slice of it');
c.reputation = 0;

/* ---- crews, gear, a base: all reachable at zero reputation ---- */
assert.ok(companyAction(S, b, 'premises', '').ok, 'a base can be rented at zero reputation');
assert.ok(buySiteGear(S, b, 'tools', 'standard', false).ok, 'gear can be bought at zero reputation');
assert.ok(buySiteGear(S, b, 'machine', 'standard', false).ok, 'the machine too');
for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, `${role} hired at zero reputation`);
assert.ok(formCrew(S, b).ok, 'a crew forms at zero reputation');
assert.equal(gearCoverage(b).crews >= 1, true);
assert.ok(siteBase(b).crews >= 1);

/* ---- a bid is allowed, and reputation only tilts the odds ---- */
const fitout = rollTenders(S, b).find(t => t.scope === 'fitout');
assert.equal(tenderRequirement(S, b, fitout).met, true, 'the smallest job asks for a crew, and the yard has one');
const chanceZero = bidOdds(S, b, fitout, 0).chance;
c.reputation = 100;
const chanceHundred = bidOdds(S, b, fitout, 0).chance;
c.reputation = 0;
assert.ok(chanceHundred > chanceZero, 'a better name wins a little more often');
assert.ok(chanceHundred - chanceZero <= 0.26, 'a little: standing is the smallest term in the odds, not the decision');
const bid = bidTender(S, b, fitout.id, 0);
assert.equal(bid.ok, true, 'the bid is taken with no reputation at all');
assert.match(bid.msg, /Won it|Lost the/, 'and it is won or lost on the odds, never refused for standing');

/* ---- a job too big for the yard says what it needs, and it is never reputation ---- */
const compound = rollTenders(S, b).find(t => t.scope === 'compound');
const req = tenderRequirement(S, b, compound);
assert.equal(req.met, false);
assert.match(req.line, /Needs 4 free crews/);
assert.match(req.line, /has 1/, 'the player’s own number sits beside the requirement');
assert.doesNotMatch(req.line, /reputation|standing/i);
const refused = bidTender(S, b, compound.id, 0);
assert.equal(refused.ok, false);
assert.match(refused.msg, /Needs 4 free crews/);
assert.doesNotMatch(refused.msg, /reputation/i);

/* ---- the copy cannot promise a gate that no longer exists ---- */
for (const f of ['src/ui/companyConstructionView.js', 'src/systems/companyConstruction.js', 'src/data/eventsMoneyHealthCareer.js']) {
  const text = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.doesNotMatch(text, /needs reputation/i, `${f} says nothing needs reputation`);
  assert.doesNotMatch(text, /reputation \d+ to register/i, `${f} does not tie registering a company to standing`);
}
const view = readFileSync(new URL('../src/ui/companyConstructionView.js', import.meta.url), 'utf8');
/* test updated for the sentence's capital, not a fault fixed: the line now opens a sentence, so it reads 'It never stops you bidding.' */
assert.match(view, /it never stops you bidding/i, 'the screen says what reputation does and does not do');

console.log('w494: reputation is shown and tilts a bid, and gates nothing: the board, bids, launching, hiring, gear and the base all work at zero.');
