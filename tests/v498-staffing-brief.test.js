/* v498 — hiring is the manager's job.
   The player sets a headcount per role and a monthly wage budget once. The manager fills the roles from the people who
   actually applied that month, cheapest first, inside the budget and the base's staff limit, and reports only what he
   could not fill. No per-worker clicking, and nothing silent. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import {
  ensureConstruction, moveIntoCompany, staffingBrief, setStaffingBrief,
  runStaffingBrief, rollApplicants, staffCap, accountBalance, SITE_ROLES
} from '../src/systems/companyConstruction.js';

function fresh() {
  /* weak33b (2026-12-31): journal ids got their own counter (S.journalSeq), so seed 498's company became biz_4
     and its March applicant roll (hashed on the company id) drew zero technicians - the fixture precondition
     "the month has applicants to hire from" moved, not the staffing rule. Seed 499's company is biz_6 and the
     same month draws architect 3, technician 3, worker 2, restoring the precondition; every assertion below
     is unchanged. */
  const S = createNewLifeState({ country: 'egy', seed: 499 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  return S;
}

function company(S) {
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Contracting', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  ensureConstruction(S, b);
  moveIntoCompany(S, b, 5e6);
  companyAction(S, b, 'premises', '');
  return b;
}

const S = fresh();
const b = company(S);
const brief = staffingBrief(S, b);
assert.equal(brief.on, false, 'the brief is off until the player turns it on');
assert.deepEqual(brief.headcount, { architect: 0, technician: 0, worker: 0 }, 'and it asks for nobody');
assert.equal(runStaffingBrief(S, b).hired.length, 0, 'an off brief hires nobody');

/* Turning it on with no headcount or no budget is refused in words rather than left doing nothing. */
assert.equal(setStaffingBrief(S, b, { on: true, budgetLocal: 100000 }).ok, false, 'a brief with no headcount is refused');
assert.equal(staffingBrief(S, b).on, false, 'and it stays off');
assert.equal(setStaffingBrief(S, b, { on: true, budgetLocal: 0, headcount: { worker: 4 } }).ok, false, 'a brief with no wage budget is refused');
assert.equal(staffingBrief(S, b).on, false, 'and it stays off too');

/* A brief with a headcount and a budget the manager can work inside. */
{const _r=setStaffingBrief(S, b, { on: true, budgetLocal: 400000, headcount: { worker: 4, technician: 2, architect: 1 } });assert.ok(_r.ok,"setStaffingBrief(S, b, { on: true, budgetLocal: 400000, headcount: { worker: 4, technician: 2, architect: 1 } }) refused: "+_r.msg);}
const pool = rollApplicants(S, b);
const cheapest = SITE_ROLES.reduce((n, role) => n + Math.min(...(pool[role] || []).map(a => a.wageLocal).concat([Infinity])), 0);
assert.ok(Number.isFinite(cheapest), 'the month has applicants to hire from');

const first = runStaffingBrief(S, b);
assert.ok(first.hired.length > 0, 'the manager hires from the month\'s applicants');
const roles = (b.staff || []).reduce((a, e) => { a[e.role] = (a[e.role] || 0) + 1; return a; }, {});
for (const role of SITE_ROLES) {
  const want = staffingBrief(S, b).headcount[role];
  if (want) assert.ok(roles[role] >= 1, `the manager put at least one ${role} on the books`);
}
assert.ok((b.staff || []).length <= staffCap(b), 'he never hires past what the base holds');

/* Running it twice in one month hires nobody the second time: one month, one fill. */
const again = runStaffingBrief(S, b);
assert.equal(again.hired.length, 0, 'the brief runs once a month');

/* A budget too small for the cheapest applicant is an exception with the number in it, not a silent stop. */
const S2 = fresh();
const b2 = company(S2);
setStaffingBrief(S2, b2, { on: true, budgetLocal: 1, headcount: { worker: 3 } });
const tight = runStaffingBrief(S2, b2);
assert.equal(tight.hired.length, 0, 'a budget of one unit hires nobody');
const budgetException = staffingBrief(S2, b2).exceptions.find(x => x.code === 'budget');
assert.ok(budgetException, 'and the manager reports the budget as the reason');
assert.match(budgetException.text, /wage budget left/, 'the exception says what is left of the budget');

/* A base that is already full is an exception too. */
const S3 = fresh();
const b3 = company(S3);
b3.staff = Array.from({ length: staffCap(b3) }, (_, i) => ({ id: 'e' + i, name: 'Person ' + i, role: 'worker', wageLocal: 1000, skill: 50, morale: 60 }));
setStaffingBrief(S3, b3, { on: true, budgetLocal: 400000, headcount: { worker: 99 } });
const full = runStaffingBrief(S3, b3);
assert.equal(full.hired.length, 0, 'a full base hires nobody');
assert.ok(staffingBrief(S3, b3).exceptions.some(x => x.code === 'space'), 'and the base is named as the reason');

/* Off again: no more hiring, and the exceptions clear. */
{const _r=setStaffingBrief(S3, b3, { on: false });assert.ok(_r.ok,"setStaffingBrief(S3, b3, { on: false }) refused: "+_r.msg);}
runStaffingBrief(S3, b3);
assert.equal(staffingBrief(S3, b3).exceptions.length, 0, 'an off brief reports nothing and hires nobody');

console.log('v498 staffing brief: ok');
