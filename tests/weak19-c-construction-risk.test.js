/* Weak19-C: construction/development/property market risk.
   Genuine defects fixed: bidding under raised the price of losing
   (odds sign inverted), a won/lost tender could be re-bid and farmed,
   bidding freed a crew that was building the company's own site,
   a finished plot could be built on again for no second land price,
   a caller-supplied land figure could walk past the margin refusal,
   and a developed unit's sale price never felt the housing market.
   Expansion: contractor tiers with permit wait, seeded delay/overrun
   risk and a delay choice, phased handover, off-plan sales capped
   at 60% of units, and the modelled market cycle on sale prices.
   Old projects with no contractor chosen keep fixed price/months. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import {
  buyPlot, startProject, advancePropertyDevelopment, sellUnit, unitSaleNow,
  offPlanQuote, sellOffPlan, resolveBuildDelay, abandonBuild, CONTRACTORS, permitMonthsFor
} from '../src/systems/propertyDev.js';
import {
  ensureConstruction, rollTenders, bidTender, bidOdds, reconcileCrews, tickJobs
} from '../src/systems/companyConstruction.js';
import { propertyMarketYear, propertyMarketFactor, propertyCycle } from '../src/systems/propertyMarketRisk.js';
import { renderDevelopSubtabHtml } from '../src/ui/propertyDevView.js';

function fresh(seed = 1903) {
  const S = createNewLifeState({ country: 'egy', seed });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  return S;
}
function plotAndStart(S, opts) {
  const bought = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.ok(bought.ok, bought.msg);
  const started = startProject(S, bought.plot.id, { unitTypeId: 'apartment', buildKind: 'apartments', ...opts });
  assert.ok(started.ok, started.msg);
  return { plot: bought.plot, p: started.project };
}
function runToDone(S, p, cap = 60) {
  let months = 0;
  while (!p.done && months < cap) {
    if (p.pendingDelay) assert.ok(resolveBuildDelay(S, p.id, 'accept').ok);
    advancePropertyDevelopment(S); months++;
  }
  assert.ok(p.done, 'build finishes');
  return months;
}

/* --- tender odds: under is better, one bid only --- */
{
  const S = fresh();
  const b = createBusiness(S, 'enterprise_construction', 'Risk Contracting', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  const c = ensureConstruction(S, b);
  b.equipment = { lots: [{ type: 'tools', quantity: 1 }, { type: 'machine', quantity: 1 }] };
  c.crews = [{ id: 'crew_a', name: 'Crew 1', projectId: null, engineerId: 'e1', workerIds: ['w1', 'w2', 'w3'], incomplete: false }];
  rollTenders(S, b);
  const t = c.tenders[0];
  const atAsk = bidOdds(S, b, t, 0).chance;
  const under5 = bidOdds(S, b, t, 0.05).chance;
  const under10 = bidOdds(S, b, t, 0.10).chance;
  assert.ok(under10 > under5 && under5 > atAsk, `10% under (${under10}) beats 5% under (${under5}) beats asking (${atAsk})`);
  const first = bidTender(S, b, t.id, 0.1);
  assert.ok(first.ok, first.msg);
  const jobsAfterFirst = c.jobs.length;
  const again = bidTender(S, b, t.id, 0);
  assert.equal(again.ok, false, 'a tender takes one bid, win or lose');
  assert.equal(c.jobs.length, jobsAfterFirst, 're-bidding farms no duplicate job');

  /* a crew on the company's own development site is not freed by bidding */
  c.crews[0].projectId = 'dev_own';
  S.propertyDev = { plots: [], projects: [{ id: 'dev_own', companyId: b.id, done: false }], units: [] };
  assert.equal(reconcileCrews(S, b, c), 0, 'own-site crew stays on site');
  assert.equal(c.crews[0].projectId, 'dev_own');
  S.propertyDev.projects[0].done = true;
  assert.equal(reconcileCrews(S, b, c), 1, 'finished site frees the crew');
  assert.equal(c.crews[0].projectId, null);

  /* one month of job work per month, however often the tick runs */
  const job = { id: 'job_x', label: 'Fit-out', price: 600000, perMonth: 100000, materialsPerMonth: 10000, months: 6, monthsLeft: 6, paid: 0, problems: [], crewId: 'crew_a', claims: [] };
  c.jobs = [job]; c.crews[0].projectId = 'job_x'; c.treasury.balance = 1000000;
  tickJobs(S, b);
  const balAfterOne = c.treasury.balance;
  tickJobs(S, b);
  assert.equal(job.claims.length, 1, 'second tick in the same month raises no second claim');
  assert.equal(c.treasury.balance, balAfterOne, 'and charges no second materials bill');
}

/* --- plot guards --- */
{
  const S = fresh();
  assert.equal(buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 400 }).ok, false, '400 floors refused');
  assert.equal(buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 5, floors: 2 }).ok, false, '5 m2 plot refused');
  const { plot, p } = plotAndStart(S, {});
  assert.equal(p.totalMonths, 11, 'no contractor chosen: old fixed months, old save behaviour');
  assert.equal(p.buildCostTotal, 9850 * 600 * 5, 'no contractor chosen: old fixed price');
  runToDone(S, p);
  const units = S.propertyDev.units.length;
  const rebuild = startProject(S, plot.id, { unitTypeId: 'apartment', buildKind: 'apartments' });
  assert.equal(rebuild.ok, false, 'a finished building stands on the plot; no second build on the same land');
  assert.equal(S.propertyDev.units.length, units, 'no free second set of units');
}

/* --- contractor tiers, permit, quote equals charge --- */
{
  const prices = {};
  for (const tier of CONTRACTORS) {
    const S = fresh();
    const { p } = plotAndStart(S, { contractor: tier.id });
    prices[tier.id] = p.buildCostTotal;
    assert.equal(p.permitMonthsLeft, permitMonthsFor(5), tier.id + ' waits for the permit');
    assert.equal(p.totalMonths, 11 + 1, tier.id + ' total is permit plus build');
    const cashBefore = S.money.cash;
    advancePropertyDevelopment(S);
    assert.equal(p.permitMonthsLeft, 0, 'permit month passes');
    assert.equal(S.money.cash, cashBefore, 'no instalment taken while the permit waits');
    assert.equal(sellOffPlan(S, p.id).ok, true, 'off-plan opens after the permit');
  }
  assert.ok(prices.cheap < prices.standard && prices.standard < prices.careful, 'cheap under, careful over, standard between');
  assert.equal(prices.standard, 9850 * 600 * 5, 'standard is the quoted build price');
}

/* --- off-plan: cap, discount, no double landing, refund on write-off --- */
{
  const S = fresh();
  const { p } = plotAndStart(S, { contractor: 'standard' });
  assert.equal(sellOffPlan(S, p.id).ok, false, 'no off-plan sale before the permit');
  advancePropertyDevelopment(S); /* permit */
  const q = offPlanQuote(S, p);
  assert.equal(q.cap, Math.floor(p.unitsPlanned * 0.6), 'off-plan stops at 60% of units');
  assert.ok(q.price < q.finishedPrice, 'off-plan price is under the finished price');
  const cashBefore = S.money.cash;
  const sold = sellOffPlan(S, p.id);
  assert.ok(sold.ok, sold.msg);
  assert.equal(S.money.cash, cashBefore + q.price, 'the quoted off-plan price is the price paid');
  let guard = 0;
  while (sellOffPlan(S, p.id).ok && guard++ < 40) { /* sell to the cap */ }
  assert.equal(p.offPlan.length, q.cap, 'the cap holds however often the button is tapped');
  runToDone(S, p);
  assert.equal(S.propertyDev.units.length, p.unitsPlanned - q.cap, 'off-plan units never land in the portfolio');
  assert.equal(new Set(S.propertyDev.units.map(u => u.number)).size, S.propertyDev.units.length, 'no unit lands twice');
}
{
  const S = fresh();
  const { p } = plotAndStart(S, { contractor: 'cheap' });
  advancePropertyDevelopment(S);
  assert.ok(sellOffPlan(S, p.id).ok);
  const receipts = p.offPlan[0].price;
  const cashBefore = S.money.cash;
  const res = abandonBuild(S, p);
  assert.equal(res.refund, receipts, 'write-off refunds off-plan buyers in full');
  assert.equal(S.money.cash, cashBefore - receipts, 'the refund actually leaves the cash');
}

/* --- delay choice and overrun cap, across seeds --- */
{
  let delays = 0, overruns = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const S = fresh(seed * 77);
    const { p } = plotAndStart(S, { contractor: 'cheap' });
    let guard = 0;
    while (!p.done && guard++ < 60) {
      if (p.pendingDelay) {
        delays++;
        const cost = p.pendingDelay.overtimeCost;
        const cashBefore = S.money.cash;
        const res = resolveBuildDelay(S, p.id, seed % 2 ? 'pay' : 'accept');
        assert.ok(res.ok, res.msg);
        if (seed % 2) assert.equal(S.money.cash, cashBefore - cost, 'overtime quote equals charge');
        assert.equal(p.pendingDelay, null, 'the choice clears the delay');
      }
      advancePropertyDevelopment(S);
    }
    assert.ok(p.done, 'seed ' + seed + ' finishes');
    if (p.overrunTotal > 0) overruns++;
    assert.ok((p.overrunTotal || 0) <= Math.round(p.buildCostBase * 0.15), 'overruns capped at 15% of the original price');
    assert.ok(Math.abs(p.paidSoFar - p.buildCostTotal) < 1e-6, 'the whole (overrun) cost is paid by completion');
  }
  assert.ok(delays > 0, 'cheap builds do hit delays across 30 seeds (' + delays + ')');
  assert.ok(overruns > 0, 'cheap builds do run over across 30 seeds (' + overruns + ')');
}

/* --- phased handover --- */
{
  const S = fresh();
  const { p } = plotAndStart(S, { contractor: 'standard', phase: 'staged' });
  assert.equal(p.buildCostTotal, Math.round(9850 * 600 * 5 * 1.03), 'phasing costs 3% over, quoted at the start');
  let sawPhase1 = false, guard = 0;
  while (!p.done && guard++ < 60) {
    if (p.pendingDelay) resolveBuildDelay(S, p.id, 'accept');
    advancePropertyDevelopment(S);
    if (p.phase1Done && !p.done && S.propertyDev.units.length > 0) sawPhase1 = true;
  }
  assert.ok(p.done);
  assert.ok(sawPhase1, 'lower floors landed while the top was still building');
  assert.equal(S.propertyDev.units.length, p.unitsPlanned, 'every unit lands exactly once across both phases');
  const S2 = fresh();
  const bought = buyPlot(S2, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 2 });
  assert.ok(bought.ok, bought.msg);
  assert.equal(startProject(S2, bought.plot.id, { contractor: 'standard', phase: 'staged' }).ok, false, 'phasing needs 3+ floors');
}

/* --- market cycle on sale prices --- */
{
  const S = fresh(42);
  /* yearly figures unchanged from the original model */
  const m = propertyMarketYear({ seed: 42, year: 2026 }, 'egy');
  assert.ok(['housing downturn', 'soft housing market', 'steady housing market', 'strong housing market'].includes(m.label));
  assert.equal(propertyMarketFactor(S, 'egy', 2026, 2026), 1, 'same year, no movement');
  const fwd = propertyMarketFactor(S, 'egy', 2020, 2026);
  const back = propertyMarketFactor(S, 'egy', 2026, 2020);
  assert.ok(Math.abs(fwd * back - 1) < 0.02, 'the factor is one index read two ways, not a reroll');
  assert.ok(propertyMarketFactor(S, 'egy', 1960, 2126) <= 2.2, 'a century of compounding is capped');
  assert.match(propertyCycle(S, 'egy').line, /modelled/);
  /* a unit minted in an earlier year sells at the market-adjusted
     price, and the quote is the charge */
  const { p } = plotAndStart(S, {});
  runToDone(S, p);
  const u = S.propertyDev.units.find(x => !x.commercial);
  S.year = 2031;
  const quoted = unitSaleNow(S, u);
  const cashBefore = S.money.cash;
  assert.ok(sellUnit(S, u.id).ok);
  assert.equal(S.money.cash - cashBefore, quoted, 'sale quote equals sale charge in a later market year');
}

/* --- the card names the choices in plain words --- */
{
  const S = fresh();
  const bought = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 });
  assert.ok(bought.ok, bought.msg);
  const html = renderDevelopSubtabHtml(S, {});
  assert.match(html, /Cheap contractor/);
  assert.match(html, /Careful contractor/);
  assert.match(html, /Lower floors first/);
  assert.match(html, /permit waits first/);
  assert.match(html, /modelled/);
}

console.log('weak19-c construction risk ok');
