// Staged build: four stage bills 35/30/20/15 paid in advance of each stage, a contractor who can stop mid-stage
// by tier, and the three routes out — replace, finish it yourself, court on the contract and stage receipts.
// The court playthrough is forced: the failure plan on the record is set by hand, everything after it is the game.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { purchaseLandPlot, startCustomConstructionOnLand, landBuildQuote, landBuildFailureRoutes, resolveLandBuildFailure, payLandBuildStage, tickMegaSystemsMonthly } from '../src/systems/completeLifeSystems.js';
import { BUILD_STAGES, CONTRACTORS, stageAmounts, stageMonths, specQuote, defaultSpec } from '../src/systems/landSpec.js';
import { eraBuildCostPerM2 } from '../src/data/economy.js';
import { formatMoney } from '../src/data/countries.js';
import { renderRealEstateTabHtml } from '../src/ui/views.js';

const PLOT = 'land_hs_egy_katameya-eastern-cairo';
function life(seed = 411, year = 1996) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: year - 30, gender: 'm' });
  ensureExtendedState(S);
  S.country = 'egy'; S.homeCountry = 'egy'; S.city = 'Cairo';
  S.year = year; S.month = 4; S.pacing = 'monthly';
  S.player.birthYear = year - 30; S.player.age = 30;
  S.money.cash = 900_000_000; S.money.savings = 0;
  S.housing.lands = []; S.housing.properties = [];
  const bought = purchaseLandPlot(S, PLOT);
  assert.equal(bought.ok, true, bought.msg);
  return { S, land: S.housing.lands[0] };
}
const tick = (S, clearPlan = true) => {
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
  tickMegaSystemsMonthly(S);
  const bp = S.housing.lands[0] && S.housing.lands[0].buildProject;
  if (clearPlan && bp && bp.status !== 'stalled') bp.failurePlan = null;
};
const stageBills = S => (S.ledger || []).filter(r => /^Stage bill/.test(r.label || ''));
const journalText = S => (S.journal || []).map(j => typeof j === 'string' ? j : j.text || '').join('\n');

// 1. The contract itself: 35/30/20/15, amounts and months each sum exactly, in any era or country.
{
  assert.deepEqual(BUILD_STAGES.map(s => s.share), [0.35, 0.30, 0.20, 0.15]);
  for (const total of [1, 999, 1000001, 47382910]) assert.equal(stageAmounts(total).reduce((a, b) => a + b, 0), total);
  for (const m of [6, 9, 11, 17]) assert.equal(stageMonths(m).reduce((a, b) => a + b, 0), m);
  const egy96 = specQuote(defaultSpec(), 400, { perM2: eraBuildCostPerM2('egy', 1996), convert: n => n });
  const usa26 = specQuote(defaultSpec(), 400, { perM2: eraBuildCostPerM2('usa', 2026), convert: n => n });
  assert.deepEqual(egy96.stages.map(s => s.share), usa26.stages.map(s => s.share), 'the shares are the contract, not the country');
  assert.notEqual(egy96.total, usa26.total, 'the money the shares are of moves with era and country');
  const risk = id => CONTRACTORS.find(c => c.id === id).failureRisk;
  const reach = id => CONTRACTORS.find(c => c.id === id).recoverableShare;
  assert.ok(risk('budget') > risk('standard') && risk('standard') > risk('premium'), 'cheaper tier, likelier to stop');
  assert.ok(reach('budget') < reach('standard') && reach('standard') < reach('premium'), 'cheaper tier, less for a court to reach');
}

// 2. Happy path: four bills, each once, summing to the quote; the journal names stage and amount.
{
  const { S, land } = life();
  const q = landBuildQuote(S, land.id, defaultSpec());
  const r = startCustomConstructionOnLand(S, land.id, defaultSpec());
  assert.equal(r.ok, true, r.msg);
  const bp = land.buildProject; bp.failurePlan = null;
  assert.equal(bp.stages[0].status, 'paid');
  assert.equal(bp.paidPlayer, q.stages[0].amount);
  const cash0 = S.money.cash;
  assert.equal(payLandBuildStage(S, land.id).ok, false, 'no bill due, nothing payable');
  assert.equal(S.money.cash, cash0, 'a refused stage payment charges nothing');
  for (let i = 0; i < q.months + 3 && S.housing.lands.length; i++) tick(S);
  assert.equal(S.housing.lands.length, 0, 'the build completes inside its quoted months');
  const bills = stageBills(S);
  assert.equal(bills.length, 4, 'exactly four stage bills: ' + bills.map(b => b.label).join(' | '));
  assert.deepEqual(bills.map(b => -b.delta).sort((a, b) => b - a), q.stages.map(s => s.amount).sort((a, b) => b - a));
  assert.equal(bills.reduce((a, b) => a - b.delta, 0), q.total, 'the bills sum to the quote, no double charge');
  const p = S.housing.properties.slice(-1)[0];
  assert.equal(p.buildPaidPlayer, q.total);
  assert.ok(p.buildStages.every(st => st.status === 'complete'));
  const j = journalText(S);
  for (const [i, st] of q.stages.entries()) {
    assert.ok(j.includes(`stage ${i + 1} of 4`) && j.includes(formatMoney(st.amount, 'egy')), `journal names stage ${i + 1} and its amount`);
  }
}

// 3. A bill that cannot be covered stands due: work pauses, nothing else is charged, paying it resumes once.
{
  const { S, land } = life(412);
  startCustomConstructionOnLand(S, land.id, defaultSpec());
  const bp = land.buildProject; bp.failurePlan = null;
  S.money.cash = 0; S.money.savings = 0;
  for (let i = 0; i < bp.stages[0].months; i++) tick(S);
  assert.equal(bp.status, 'awaiting_payment');
  assert.equal(bp.stages[1].status, 'due');
  const progress = bp.progressPct, billsBefore = stageBills(S).length;
  tick(S); tick(S);
  assert.equal(bp.progressPct, progress, 'no progress while the bill stands due');
  assert.equal(stageBills(S).length, billsBefore, 'no charge while the bill stands due');
  assert.ok(journalText(S).includes(formatMoney(bp.stages[1].amount, 'egy')), 'the due bill is named in the journal');
  S.money.cash = bp.stages[1].amount;
  assert.equal(payLandBuildStage(S, land.id).ok, true);
  assert.equal(S.money.cash, 0, 'the bill is taken exactly once, in full');
  assert.equal(payLandBuildStage(S, land.id).ok, false, 'the same bill cannot be paid twice');
  assert.equal(bp.status, 'building');
}

// 4. Forced failure in stage 2, court first, then a replacement contractor finishes it.
{
  const { S, land } = life(413);
  const spec = { ...defaultSpec(), contractorId: 'budget' };
  const q = landBuildQuote(S, land.id, spec);
  startCustomConstructionOnLand(S, land.id, spec);
  const bp = land.buildProject; bp.failurePlan = null;
  for (let i = 0; i < q.stages[0].months; i++) tick(S);
  assert.equal(bp.stages[1].status, 'paid', 'stage 2 is billed when stage 1 is standing');
  assert.equal(bp.paidPlayer, q.stages[0].amount + q.stages[1].amount);
  bp.failurePlan = { stagePos: 1, afterMonths: 1, deliveredFraction: 0.5 };
  tick(S, false);
  assert.equal(bp.status, 'stalled');
  const delivered = q.stages[0].amount + Math.round(q.stages[1].amount * 0.5);
  assert.equal(bp.failure.deliveredWorkPlayer, delivered, 'the work standing is stage 1 plus half of stage 2');
  assert.equal(bp.failure.lossPlayer, bp.paidPlayer - delivered, 'the loss is only the undelivered stage money');
  const j1 = journalText(S);
  assert.ok(j1.includes('stage 2 of 4') && j1.includes(formatMoney(bp.failure.lossPlayer, 'egy')), 'journal names the stage and the loss');
  const billsAtStall = stageBills(S).length, progressAtStall = bp.progressPct;
  tick(S); tick(S);
  assert.equal(stageBills(S).length, billsAtStall, 'a stalled build takes no bills');
  assert.equal(bp.progressPct, progressAtStall, 'a stalled build makes no progress');

  const routes = landBuildFailureRoutes(S, land.id);
  assert.ok(routes && routes.self.allowed);
  assert.equal(routes.court.recoverablePlayer, Math.floor(bp.failure.lossPlayer * 0.25), 'a budget firm: a court reaches a quarter of the loss');
  const html = renderRealEstateTabHtml(S, { reSub: 'lands', propMarket: 'local' });
  assert.ok(!/undefined|NaN/.test(html));
  assert.ok(html.includes('The contractor stopped') && html.includes('Finish it yourself') && html.includes('Court: claim'), 'the plot row shows the failure and the routes out');

  // Court: fee once, build still stalled, recovery capped and paid exactly once.
  const cashBeforeCourt = S.money.cash;
  assert.equal(resolveLandBuildFailure(S, land.id, 'court').ok, true);
  assert.equal(cashBeforeCourt - S.money.cash, routes.court.fee, 'the counsel fee is the quoted fee');
  assert.equal(bp.status, 'stalled', 'court does not finish the house');
  const cashAfterCourt = S.money.cash;
  assert.equal(resolveLandBuildFailure(S, land.id, 'court').ok, false, 'the same claim cannot be filed twice');
  assert.equal(S.money.cash, cashAfterCourt, 'a refused second filing charges nothing');
  assert.ok(journalText(S).includes(formatMoney(routes.court.lossPlayer, 'egy')), 'journal names the amount claimed');

  // Replace with a standard contractor: only undelivered work, plus the takeover premium.
  const replace = routes.replace.find(r => r.contractorId === 'standard');
  const remainingWork = q.total - delivered;
  assert.equal(replace.amount, Math.round(remainingWork * (1.0 / 0.88) * 1.08));
  const cashBeforeReplace = S.money.cash;
  assert.equal(resolveLandBuildFailure(S, land.id, 'replace', { contractorId: 'standard' }).ok, true);
  assert.equal(cashBeforeReplace - S.money.cash, replace.firstBill, 'the first replacement bill is the quoted first bill');
  assert.equal(bp.status, 'building');
  assert.equal(bp.remainingDrawPlayer, replace.amount - replace.firstBill);
  for (let i = 0; i < 40 && S.housing.lands.length; i++) tick(S);
  assert.equal(S.housing.lands.length, 0, 'the replacement finishes the build');
  const p = S.housing.properties.slice(-1)[0];
  assert.equal(p.buildPaidPlayer, q.stages[0].amount + q.stages[1].amount + replace.amount, 'paid in all: two stages to the failed firm, the rest once to the replacement');
  assert.equal(stageBills(S).reduce((a, b) => a - b.delta, 0), p.buildPaidPlayer, 'every pound paid is a stage bill, none charged twice');
  const loss = (S.legal.civilLosses || []).find(x => x.kind === 'contractor_failure');
  assert.equal(loss.status, 'settled', 'the court claim settles while the build is finished');
  assert.equal(loss.paidLocal, routes.court.recoverablePlayer, 'recovery is the capped reachable share, no more');
  const recoveries = (S.ledger || []).filter(r => r.label === 'Civil claim: released frozen funds');
  assert.equal(recoveries.length, 1, 'the recovery is paid exactly once');
  assert.equal(recoveries[0].delta, routes.court.recoverablePlayer);
  assert.ok(journalText(S).includes(formatMoney(routes.court.recoverablePlayer, 'egy')), 'journal names the recovered amount');
}

// 5. Finish it yourself on a villa; refused on an apartment block, which needs a licensed contractor.
{
  const { S, land } = life(414);
  startCustomConstructionOnLand(S, land.id, { ...defaultSpec(), contractorId: 'premium' });
  const bp = land.buildProject;
  bp.failurePlan = { stagePos: 0, afterMonths: 1, deliveredFraction: 0.25 };
  tick(S, false);
  assert.equal(bp.status, 'stalled');
  const routes = landBuildFailureRoutes(S, land.id);
  assert.ok(routes.self.amount < routes.replace.find(r => r.contractorId === 'premium').amount, 'self-build undercuts the premium firm');
  assert.equal(resolveLandBuildFailure(S, land.id, 'self').ok, true);
  assert.equal(bp.status, 'self_build');
  assert.ok(bp.qualityFactor < 1.06, 'your own finish is not the premium finish');
  for (let i = 0; i < 60 && S.housing.lands.length; i++) tick(S);
  assert.equal(S.housing.lands.length, 0, 'the self-build finishes, slower');
  assert.ok(S.housing.properties.slice(-1)[0].contractorFailure, 'the finished property keeps the failure on its record');
}
{
  const { S, land } = life(415);
  startCustomConstructionOnLand(S, land.id, { ...defaultSpec(), typeId: 'apartment_building' });
  const bp = land.buildProject;
  bp.failurePlan = { stagePos: 0, afterMonths: 1, deliveredFraction: 0.5 };
  tick(S, false);
  assert.equal(bp.status, 'stalled');
  const self = resolveLandBuildFailure(S, land.id, 'self');
  assert.equal(self.ok, false);
  assert.match(self.msg, /licensed contractor/);
  assert.equal(resolveLandBuildFailure(S, land.id, 'replace', { contractorId: 'budget' }).ok, true);
}

console.log('staged build ok: 35/30/20/15 bills once each, due bill pauses work, forced stage-2 failure, court capped and once, replacement and self-build finish, apartment block refuses self-build');
