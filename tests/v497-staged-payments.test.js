import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { ensureConstruction, tickJobs, RETENTION_RATE, PAYMENT_LAG_MONTHS } from '../src/systems/companyConstruction.js';

function company() {
  const S = createNewLifeState({ country: 'egy', seed: 9 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 30; S.money.cash = 1e7;
  const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  const c = ensureConstruction(S, b);
  return { S, b, c };
}

/* one month on site is one claim: 5% held, the rest due two months later, nothing banked this month */
{
  const { S, b, c } = company();
  const job = { id: 'job_a', label: 'Shop fit-out', price: 1_000_000, perMonth: 100_000, materialsPerMonth: 0, months: 10, monthsLeft: 10, paid: 0, problems: [], crewId: 'crew_a' };
  c.jobs = [job];
  c.crews = [{ id: 'crew_a', name: 'Crew 1', projectId: 'job_a', engineerId: 'e1', workerIds: ['w1', 'w2', 'w3'], incomplete: false }];
  c.treasury.balance = 0;
  tickJobs(S, b);
  assert.equal(job.claims.length, 1, 'no claim was raised for the month');
  const claim = job.claims[0];
  assert.equal(claim.gross, 100_000);
  assert.equal(claim.retention, Math.round(100_000 * RETENTION_RATE));
  assert.equal(claim.net, 100_000 - claim.retention);
  assert.equal(claim.dueMonth, (S.year * 12 + S.month) + PAYMENT_LAG_MONTHS);
  assert.equal(c.treasury.balance, 0, 'the claim was banked on the day it was claimed, not on the payment date');
  assert.equal(job.retentionHeld, claim.retention);
}

/* the claim lands on its due month, and a late client pays financing cost on top */
{
  const { S, b, c } = company();
  const job = { id: 'job_b', label: 'Villa', price: 1_000_000, perMonth: 100_000, materialsPerMonth: 0, months: 10, monthsLeft: 10, paid: 0, problems: [], crewId: 'crew_b' };
  c.jobs = [job];
  c.crews = [{ id: 'crew_b', name: 'Crew 1', projectId: 'job_b', engineerId: 'e1', workerIds: ['w1', 'w2', 'w3'], incomplete: false }];
  c.treasury.balance = 0;
  tickJobs(S, b);
  const first = job.claims[0];
  const due = first.dueMonth + (first.lateMonths || 0);
  let months = 1;
  while ((S.year * 12 + S.month) < due) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } tickJobs(S, b); months += 1; assert.ok(months < 40); }
  assert.equal(first.paidMonth, due, 'the claim did not land on its payment month');
  assert.ok(c.treasury.balance >= first.net, 'the claim was not banked');
  if (first.lateMonths > 0) assert.ok(first.lateFee > 0, 'a late client paid no financing cost');
}

/* handover releases the retention as a final claim on the same clock */
{
  const { S, b, c } = company();
  const job = { id: 'job_c', label: 'Tiny job', price: 60_000, perMonth: 20_000, materialsPerMonth: 0, months: 3, monthsLeft: 1, paid: 40_000, problems: [], crewId: 'crew_c', claims: [] };
  c.jobs = [job];
  c.crews = [{ id: 'crew_c', name: 'Crew 1', projectId: 'job_c', engineerId: 'e1', workerIds: ['w1', 'w2', 'w3'], incomplete: false }];
  c.treasury.balance = 0;
  tickJobs(S, b);
  assert.equal(job.done, true, 'the job did not finish');
  const ret = (job.claims || []).find(x => x.retentionRelease);
  assert.ok(ret, 'the retention was not released at handover');
  assert.equal(job.retentionHeld, 0);
  assert.equal(ret.dueMonth, (S.year * 12 + S.month) + PAYMENT_LAG_MONTHS);
}
console.log('v497 staged payments ok');
