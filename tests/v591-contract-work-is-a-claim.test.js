/* v591 — A JOB ON SITE IS MONEY OWED, AND THE MONEY TAB SAYS SO.
   Hawaa Construction read TAKINGS 7,224 against 18,333 of costs while a 58,800 job ran over three months: a claim is raised
   for each month on site and the client then has 60 days to pay it, with 5% held until handover, so the job's money is a
   receivable the money tab never mentioned. This row names the claim, the hold-back and when the first payment is due. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
import { ensureConstruction } from '../src/systems/companyConstruction.js';

function con(job) {
  const S = createNewLifeState({ country: 'egy', seed: 591 });
  ensureExtendedState(S);
  S.year = 1997; S.month = 4; S.player.age = 26; S.money.cash = 1e6;
  createBusiness(S, 'enterprise_construction', 'Hawaa Construction', {});
  const biz = S.career.businesses.find(b => b.typeId === 'enterprise_construction');
  const c = ensureConstruction(S, biz);
  c.jobs = job ? [job] : [];
  biz.lastPL = { year: S.year, month: S.month, revenue: 7224, costs: 18333, profit: -11109, net: -11109, tax: 0, wages: 12000, rent: 0, other: 6333 };
  biz.history = [biz.lastPL];
  return { S, biz };
}
const nowKey = 1997 * 12 + 4;

/* a claim already raised, not yet paid */
{
  const job = { id: 'job_1', label: 'Cairo North School', price: 58800, months: 3, perMonth: 19600, monthsLeft: 2, crewId: 'c1', paid: 19600,
    claims: [{ id: 'job_1-c1', monthKey: nowKey, gross: 19600, retention: 980, net: 18620, dueMonth: nowKey + 2, paidMonth: null }] };
  const { S, biz } = con(job);
  const html = renderBusinessWorkspace(S, biz, 'money');
  assert.match(html, /Claimed on the jobs, not paid yet/, 'the claim is named on the money tab');
  assert.match(html, /18,620 EGP/, 'the claim prints what is due after the hold-back');
  assert.match(html, /Cairo North School, 58,800 EGP over 3 months/, 'the row names the job and its price');
  assert.match(html, /980 EGP held until handover/, 'the hold-back prints its own figure');
  assert.match(html, /First payment Jun 1997, 2 months away/, 'the due month is the claim month plus the 60-day lag');
  assert.ok(!/Claimed on the jobs/.test(renderBusinessWorkspace(con(null).S, con(null).biz, 'money')), 'no job, no row');
}
/* on site with nothing claimed yet: the screen says the job adds nothing this month, and why */
{
  const job = { id: 'job_2', label: 'Cairo North School', price: 58800, months: 3, perMonth: 19600, monthsLeft: 3, crewId: 'c1', paid: 0, claims: [] };
  const { S, biz } = con(job);
  const html = renderBusinessWorkspace(S, biz, 'money');
  assert.match(html, /On site, nothing claimed yet/, 'a job that has not claimed says so');
  assert.match(html, /First claim at the end of Apr 1997, paid 60 days later/, 'and names when the first claim is raised');
}
console.log('v591: contract work shows as a claim with a due month, not as missing money.');
