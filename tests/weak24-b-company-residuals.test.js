/* Weak24-B: company/business residuals from Weak19/21.
   Measured before the fix (Egypt 2026, seed 771 fixtures below):
   - The cut competition/compliance desks had exit renders but no menu
     row reached them: more-risk/more-rivals were desk branches the
     DESKS list never named, so a live policy's close button was on no
     screen and the modelled premium kept settling.
   - Receivables terms promised modelled +7% demand (net60) and the
     legacy month never read the factor: consulting, car wash, cafe
     and salon earned the control month to the pound while half their
     sales were billed late.
   - Marketing at a capacity ceiling settled as a pure loss: an
     enterprise consultancy's month never reads the ads it was sold,
     a gym sold 245 of 245 hand-over items and was still offered ads,
     and a stock-bound salon/cafe month delivered 0 extra takings.
   - Rebrand settled exactly 0 over three months on salon (19,833),
     gym (20,736) and fruit stall (82,500): the repeat wave was thrown
     away at the service/floor ceiling.
   - Car wash equipment (35,000) settled exactly 0: other costs read
     0 and the recorded-total wage floor absorbed the whole saving. */
import assert from 'node:assert/strict';

globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { createBusiness } = await import('../src/systems/businessEngine.js');
const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
const imp = await import('../src/systems/businessImprovements.js');
const ops = await import('../src/systems/businessOperations.js');
const rec = await import('../src/systems/companyReceivables.js');
const comp = await import('../src/systems/companyCompetition.js');
const compl = await import('../src/systems/companyCompliance.js');
const screens = await import('../src/ui/businessScreens.js');
const { businessCostTotal } = await import('../src/systems/businessCostLines.js');
const { formatMoney } = await import('../src/data/countries.js');

function setup(type, seed = 771) {
  const s = createNewLifeState({ country: 'egy', seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 3; s.player.age = 35; s.money.cash = 5e7; s.city = 'Alexandria';
  s.education = s.education || {};
  s.education.degrees = ['business_finance', 'law', 'medicine', 'engineering', 'computer_science'];
  createBusiness(s, type, 'Test ' + type, { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = s.career.businesses.find(b => b.typeId === type);
  assert.ok(biz, type + ' created');
  return { s, biz };
}
function settledDelta(type, act, months = [6, 7, 8], pre = [4, 5]) {
  const a = setup(type), b = setup(type);
  for (const m of pre) { a.s.month = m; b.s.month = m; computeBusinessMonthFull(a.s, a.biz); computeBusinessMonthFull(b.s, b.biz); }
  const cash = b.s.money.cash;
  const res = act(b);
  let dRev = 0, dNet = 0, dEarned = 0;
  for (const m of months) {
    a.s.month = m; b.s.month = m;
    const pa = computeBusinessMonthFull(a.s, a.biz), pb = computeBusinessMonthFull(b.s, b.biz);
    assert.equal(pb.revenue - pb.costs, pb.profit, `${type} month ${m}: revenue minus costs is profit.`);
    assert.equal(businessCostTotal(pb), pb.costs, `${type} month ${m}: the cost rows sum to the settled month.`);
    dRev += pb.revenue - pa.revenue; dNet += pb.net - pa.net;
    dEarned += (pb.earnedRevenue ?? pb.revenue) - pa.revenue;
  }
  return { charged: cash - b.s.money.cash, dRev, dNet, dEarned, res, a, b };
}

/* 1. Cut desks: the exit is rendered and reachable, only while live. */
{
  const { s, biz } = setup('cafe');
  biz.enterprise = { sector: 'food', capacity: 1000 };
  const menuBefore = screens.renderBusinessWorkspace(s, biz, 'more');
  assert.ok(!menuBefore.includes('more-risk') && !menuBefore.includes('more-rivals'),
    'With neither state live the cut desks stay cut: no risk or rivals row is offered.');
  comp.competitionAction(s, biz, 'enable');
  compl.complianceAction(s, biz, 'enable');
  compl.complianceAction(s, biz, 'insure');
  s.month = 4; computeBusinessMonthFull(s, biz);
  const menu = screens.renderBusinessWorkspace(s, biz, 'more');
  assert.ok(menu.includes('data-area="more-risk"'), 'A live policy puts the Risk record book row on the More menu.');
  assert.ok(menu.includes('data-area="more-rivals"'), 'Live rival tracking puts the Rivals tracked row on the More menu.');
  assert.ok(menu.includes('modelled policy, close it here'), 'The risk row names the modelled policy and where it closes.');
  const risk = screens.renderBusinessWorkspace(s, biz, 'more-risk');
  assert.ok(risk.includes('Close risk record book'), 'The risk desk renders the close button for a live policy.');
  const rivals = screens.renderBusinessWorkspace(s, biz, 'more-rivals');
  assert.ok(rivals.includes('Stop tracking rivals'), 'The rivals desk renders the stop button for live tracking.');
  assert.ok(compl.complianceAction(s, biz, 'disable').ok && !biz.compliance, 'Closing the book ends the premium state.');
  assert.ok(comp.competitionAction(s, biz, 'disable').ok && !biz.competition, 'Stopping tracking ends the pressure state.');
}

/* 2. Receivables demand settles in the legacy month, capacity caps. */
for (const type of ['consulting', 'car_wash']) {
  const d = settledDelta(type, ({ s, biz }) => {
    rec.receivablesAction(s, biz, 'enable');
    return rec.receivablesAction(s, biz, 'terms', 'net60');
  }, [6]);
  assert.ok(d.res.msg.includes('Modelled trade demand +7%'), `${type}: the terms quote names the modelled +7% demand.`);
  assert.equal(d.b.biz.lastPL.receivablesDemandFactor, 1.07, `${type}: the settled month records the 1.07 modelled demand factor.`);
  assert.ok(d.dEarned > 0, `${type}: net60 earned ${d.dEarned} more than the cash-terms control month, not zero.`);
  assert.ok(d.b.biz.lastPL.creditSales > 0, `${type}: half the earned sales are billed late, so the lift is paid for in delayed cash.`);
}
{
  const d = settledDelta('cafe', ({ s, biz }) => {
    rec.receivablesAction(s, biz, 'enable');
    return rec.receivablesAction(s, biz, 'terms', 'net60');
  }, [6, 7, 8]);
  assert.ok(d.dEarned > 0, `cafe: net60 earned ${d.dEarned} more over three settled months once the shelf allowed it, not zero.`);
}

/* 3. Marketing at a capacity ceiling is refused, quote = charge. */
{
  const { s, biz } = setup('cafe');
  biz.enterprise = { sector: 'food', capacity: 1000 };
  s.month = 4; computeBusinessMonthFull(s, biz);
  const gate = ops.marketingGate(s, biz);
  assert.ok(gate.blocked && gate.kind === 'detailed', 'A detailed company is gate-blocked from legacy ads.');
  const cash = s.money.cash;
  const r = ops.spendMarketing(s, biz, 'radio');
  assert.equal(r.ok, false, 'The engine refuses the enterprise ad spend.');
  assert.equal(s.money.cash, cash, 'The refused enterprise spend took no cash.');
  assert.ok(r.msg.includes('would buy nothing here'), 'The refusal says the spend would buy nothing here.');
  assert.ok(ops.renderMarketingSectionHtml(s, biz).includes('disabled'), 'The screen disables what the engine refuses.');
}
for (const [type, pre] of [['gym', [4, 5]], ['salon', [4, 5, 6]]]) {
  const d = settledDelta(type, ({ s, biz }) => ops.spendMarketing(s, biz, 'radio'), [pre.at(-1) + 1], pre);
  assert.equal(d.res.ok, false, `${type} at its capacity ceiling: the ad spend is refused.`);
  assert.equal(d.charged, 0, `${type}: the refused spend charged nothing.`);
  assert.ok(d.res.msg.includes('(modelled)'), `${type}: the capacity reason is labelled modelled.`);
}
{
  /* Below the ceiling the spend still settles, and the button quote
     is the engine quote. */
  const { s, biz } = setup('salon');
  s.month = 4; computeBusinessMonthFull(s, biz);
  const html = ops.renderMarketingSectionHtml(s, biz);
  const r = ops.spendMarketing(s, biz, 'radio');
  assert.ok(r.ok, 'Salon below its ceiling can still buy ads: ' + r.msg);
  assert.ok(html.includes(`Spend ${formatMoney(r.cost, 'egy')} on Radio`), 'Button cost equals engine cost.');
  assert.ok(html.includes(`+${formatMoney(r.revenueAdd, 'egy')} money taken in`), 'Button promise equals engine promise.');
  const d = settledDelta('salon', ({ s: s2, biz: b2 }) => ops.spendMarketing(s2, b2, 'radio'), [5], [4]);
  assert.ok(d.dRev > 0 && d.dNet < d.charged, `Salon ads delivered ${d.dRev} extra takings and net ${d.dNet} under the ${d.charged} spend, no printer.`);
}

/* 4. Rebrand settles where it is sold, refused at a hard ceiling. */
for (const type of ['salon', 'gym', 'cafe']) {
  const d = settledDelta(type, ({ s, biz }) => imp.improveBusiness(s, biz, 'rebrand'));
  assert.ok(d.res.ok && d.charged > 0, `${type}: rebrand charged ${d.charged}.`);
  assert.ok(d.dRev > 0 && d.dNet > 0, `${type}: rebrand settled +${d.dRev} takings and +${d.dNet} net over three months, not zero.`);
  assert.ok(d.dNet < d.charged, `${type}: three months of rebrand net ${d.dNet} stays under its ${d.charged} price, no printer.`);
}
{
  const d = settledDelta('fruit_stall', ({ s, biz }) => imp.improveBusiness(s, biz, 'rebrand'));
  assert.equal(d.res.ok, false, 'A floor-bound fruit stall is refused a rebrand that would settle nothing.');
  assert.equal(d.charged, 0, 'The refused rebrand took no cash.');
  assert.ok(d.res.msg.includes('already served everyone its floor can hold'), 'The refusal names the floor ceiling in plain words.');
  const { s, biz } = setup('cafe');
  biz.enterprise = { sector: 'food', capacity: 1000 };
  const cash = s.money.cash;
  assert.equal(imp.improveBusiness(s, biz, 'rebrand').ok, false, 'A detailed company is refused the legacy rebrand.');
  assert.equal(s.money.cash, cash, 'The refused detailed-company rebrand took no cash.');
}

/* 5. Car wash equipment settles its saving. */
{
  const d = settledDelta('car_wash', ({ s, biz }) => imp.improveBusiness(s, biz, 'equipment'));
  assert.ok(d.res.ok && d.charged > 0, `car_wash: equipment charged ${d.charged}.`);
  assert.ok(d.b.biz.lastPL.standingCostDelta < 0, `car_wash: the settled month names an equipment saving of ${-d.b.biz.lastPL.standingCostDelta}.`);
  assert.ok(d.dNet > 0, `car_wash: equipment settled +${d.dNet} net over three months, not zero.`);
  assert.ok(d.dNet < d.charged, `car_wash: three months of saving ${d.dNet} stays under the ${d.charged} price, no printer.`);
}

console.log('Weak24-B company residuals: cut-desk exits rendered only while live, legacy receivables demand settles, marketing refused at every recorded capacity ceiling with quote = charge, rebrand settles or is refused at a hard ceiling, car wash equipment saving reaches the month, no printer.');
