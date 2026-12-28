/* Weak24-D dynasty/construction residuals (weak19):
   1. An NPC heir's own home/car vanished at continue-as-child.
   2. No keep-the-family-home choice: the home was always sold.
   3. Company-build UI had no contractor tier (the select beside the
      company button was ignored; the company card quoted base price).
   4. Off-plan sales had no country/era legality table or escrow.
   5. Subsidiary abroad loses heavily year one — verify only: the
      quote is honest and labelled modelled, so no fix. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { continueAsChild, triggerPlayerDeath, familyHomeKeepQuote } from '../src/systems/healthDirectorEngine.js';
import { buyPlot, startProject, advancePropertyDevelopment, offPlanQuote, sellOffPlan, abandonBuild, resolveBuildDelay, offPlanLegality, OFF_PLAN_RULES, contractorFor } from '../src/systems/propertyDev.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { ensureConstruction, moveIntoCompany, buySiteGear, hireSiteStaff, formCrew } from '../src/systems/companyConstruction.js';
import { renderSiteTabHtml } from '../src/ui/companyConstructionView.js';
import { internationalQuote, renderInternational } from '../src/systems/businessInternational.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import { renderLegacyScreenHtml } from '../src/ui/views.js';

function dynasty() {
  const s = createNewLifeState({ country: 'egy', seed: 7, birthYear: 1960 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 5; s.player.age = 66; s.money.cash = 800000;
  const son = createPerson(s, { age: 38, gender: 'm', role: 'child', relationLabel: 'Son', nationality: 'egy', residenceCountry: 'egy' });
  Object.assign(son, { parentIds: ['player'], leftHome: true, assets: {
    home: { id: 'h1', kind: 'apartment', tier: 'mid', price: 2000000, country: 'egy', year: 2020 },
    car: { id: 'c1', name: 'Test Car', price: 500000, country: 'egy', year: 2022 } } });
  son.career = { title: 'Engineer', employer: 'X', monthlyIncomeNative: 20000, savingsLocal: 50000 };
  const dau = createPerson(s, { age: 35, gender: 'f', role: 'child', relationLabel: 'Daughter', nationality: 'egy', residenceCountry: 'egy' });
  Object.assign(dau, { parentIds: ['player'], leftHome: true });
  dau.career = { title: 'Teacher', monthlyIncomeNative: 10000, savingsLocal: 10000 };
  s.people[son.id] = son; s.people[dau.id] = dau;
  s.relations.childIds = [son.id, dau.id];
  s.housing.properties = [{ id: 'famhome', name: 'Family Flat', shape: 'apartment', country: 'egy', city: s.city,
    nativeValue: 3000000, valueInPlayerMoney: 3000000, rentedOut: false, nativeMonthlyRent: 0,
    installmentRemaining: 0, monthsLeft: 0 }];
  s.housing.mode = 'owned'; s.housing.currentHomeId = 'famhome'; s.housing.currentHomeName = 'Family Flat';
  triggerPlayerDeath(s, 'test');
  return { s, son, dau };
}

/* 1. Own home/car carry; estate conservation vs the plain hand-over. */
{
  const { s, son, dau } = dynasty();
  const q = familyHomeKeepQuote(s, son.id);
  assert.equal(q.equity, 3000000);
  assert.equal(q.cashAfter + q.buyout, Math.abs(q.share - q.equity), 'quote splits share vs equity');
  const n = continueAsChild(s, son.id);
  assert.equal(n.housing.mode, 'owned', 'heir lives in his own home, not renting');
  assert.equal(n.housing.monthlyRent, 0);
  assert.equal(n.housing.properties.length, 1);
  assert.equal(n.housing.properties[0].valueInPlayerMoney, 2000000, 'own home at recorded price');
  assert.equal(n.cars.length, 1);
  assert.equal(n.cars[0].name, 'Test Car');
  assert.equal(n.cars[0].valueLocal, 500000);
  assert.equal(n.money.cash, q.share, 'cash share unchanged by carrying own assets');
  assert.ok(n.journal.some(j => /own .*apartment.*never part of the estate/.test(j.text)), 'journal labels own home');
  assert.ok(n.journal.some(j => /Test Car.*carries over/.test(j.text)), 'journal labels own car');
  var plainDauSavings = n.people[dau.id].career.savingsLocal;
  const page = renderLegacyScreenHtml(s);
  assert.match(page, /data-keep-home="1"/, 'death page offers keep-the-family-home');
  assert.match(page, /keep Family Flat — equity 3,000,000 EGP set against/, 'button prints the quote');
}

/* 2. Keep family home: equity against share, buyout loan, others whole. */
{
  const { s, son, dau } = dynasty();
  const q = familyHomeKeepQuote(s, son.id);
  const n = continueAsChild(s, son.id, { keepFamilyHome: true });
  assert.ok(n.housing.properties.some(p => p.id === 'famhome' && p.keptFamilyHome), 'family home kept as a property');
  assert.ok(n.housing.properties.some(p => p.ownAssetCarried), 'own home still carried beside it');
  assert.equal(n.housing.currentHomeId, 'famhome');
  assert.equal(n.money.cash, q.cashAfter, 'quote is charge: cash after');
  const loan = n.money.loans.find(l => l.purpose === 'estate_home_buyout');
  assert.equal(loan?.balance, q.buyout, 'quote is charge: buyout');
  assert.equal(loan.annualRate, 0);
  /* conservation: cash + equity - buyout = the plain cash share */
  assert.equal(n.money.cash + q.equity - q.buyout, q.share, 'estate divides to the same total');
  assert.equal(n.people[dau.id].career.savingsLocal, plainDauSavings, 'other heir paid in full, unchanged');
  assert.ok(n.journal.some(j => /kept Family Flat.*modelled.*same total/.test(j.text)), 'journal prices the keep, modelled');
  assert.ok(!n.journal.some(j => /sale of Family Flat was sold/.test(j.text)), 'kept home is not journalled as sold');
  /* a keep with no home to keep refuses whole and stays retryable */
  const d2 = dynasty(); d2.s.housing.properties = []; d2.s.housing.currentHomeId = null;
  d2.s.playerEstateRecord = null;
  assert.equal(continueAsChild(d2.s, d2.son.id, { keepFamilyHome: true }), null);
  assert.ok(!d2.s.legacyContinued, 'refusal leaves the death page retryable');
  assert.ok(continueAsChild(d2.s, d2.son.id), 'plain continue still works after the refusal');
}

/* 3. Company build takes the contractor tier; card quote = charge. */
{
  const S = createNewLifeState({ country: 'egy', seed: 493 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  const b = createBusiness(S, 'enterprise_construction', 'Tier Contracting', { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0'); b.enterprise.stage = 'trading'; ensureConstruction(S, b);
  assert.ok(moveIntoCompany(S, b, 60e6).ok);
  assert.ok(buySiteGear(S, b, 'tools', 'standard', false).ok);
  assert.ok(buySiteGear(S, b, 'machine', 'standard', false).ok);
  for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, role);
  assert.ok(formCrew(S, b).crew);
  const plot = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 }).plot;
  S.propertyDev.form = { contractor: 'careful' };
  const html = renderSiteTabHtml(S, b);
  assert.match(html, /id="cc-contractor"/, 'company card offers the tier');
  assert.match(html, /Careful contractor/, 'tier named on the card');
  const base = 9850 * 600 * 5;
  const tierTotal = Math.round(base * contractorFor('careful').costMult);
  assert.ok(html.includes(tierTotal.toLocaleString('en-US')) || html.includes((tierTotal / 1e6).toFixed(2)),
    'card quotes the tier price, not the base price');
  const started = startProject(S, plot.id, { unitTypeId: 'apartment', buildKind: 'apartments',
    builder: { companyId: b.id }, contractor: 'careful' });
  assert.ok(started.ok, started.msg);
  assert.equal(started.project.buildCostTotal, tierTotal, 'charge is the quoted tier price');
  assert.equal(started.project.contractorId, 'careful');
  assert.equal(started.project.permitMonthsLeft, 1, 'company build waits for the permit too');
  assert.equal(started.project.riskModel, 'weak19c', 'delay/overrun risk rides the company build');
}

/* 4. Off-plan legality table, cap and escrow. */
{
  for (const id of COUNTRY_IDS) assert.ok(OFF_PLAN_RULES[id], id + ' has a modelled off-plan rule');
  assert.equal(offPlanLegality('sau', 2010).legal, false, 'Saudi off-plan before the modelled start year');
  assert.equal(offPlanLegality('sau', 2026).legal, true);
  assert.equal(offPlanLegality('ind', 2015).legal, false);
  assert.equal(offPlanLegality('egy', 2026).legal, true);

  /* Egypt 2026 unchanged: 60% cap, no escrow. */
  const S = createNewLifeState({ country: 'egy', seed: 1903 });
  ensureExtendedState(S); S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  const plot = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 }).plot;
  const p = startProject(S, plot.id, { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' }).project;
  p.permitMonthsLeft = 0;
  const q = offPlanQuote(S, p);
  assert.equal(q.legal, true); assert.equal(q.capShare, 0.6); assert.equal(q.escrow, 0);
  const cashBefore = S.money.cash;
  assert.ok(sellOffPlan(S, p.id).ok);
  assert.equal(S.money.cash - cashBefore, q.price, 'no escrow: whole price arrives');

  /* An escrow country: cash now + escrow = price, escrow at handover,
     and a pre-table era refuses in words with no money moved. */
  const J = createNewLifeState({ country: 'jpn', seed: 5 });
  ensureExtendedState(J); J.year = 2026; J.month = 3; J.player.age = 30; J.money.cash = 1e12;
  const jplot = buyPlot(J, { country: 'jpn', era: 2026, city: 'tokyo', sizeSqm: 600, floors: 5 }).plot;
  const jp = startProject(J, jplot.id, { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' }).project;
  jp.permitMonthsLeft = 0;
  const jq = offPlanQuote(J, jp);
  assert.equal(jq.capShare, 0.5, 'Japan modelled cap');
  assert.ok(jq.escrow > 0 && jq.cashNow + jq.escrow === jq.price, 'quote splits price into cash now + escrow');
  const jCash = J.money.cash;
  const sale = sellOffPlan(J, jp.id);
  assert.ok(sale.ok, sale.msg);
  assert.equal(J.money.cash - jCash, jq.cashNow, 'charge is the quote: only cash-now arrives');
  assert.match(sale.msg, /held in escrow until handover \(modelled\)/);
  let guard = 0;
  while (!jp.done && guard++ < 60) {
    if (jp.pendingDelay) assert.ok(resolveBuildDelay(J, jp.id, 'accept').ok);
    advancePropertyDevelopment(J);
  }
  assert.ok(jp.done, 'build finishes');
  assert.equal(jp.offPlanEscrowReleased, jq.escrow, 'escrow released once at handover');
  assert.ok(J.journal.some(j => /escrow.*released at handover \(modelled\)/.test(j.text)), 'release journalled, modelled');

  /* Era gate on a live project: rewind the year, sale refuses, no cash. */
  const E = createNewLifeState({ country: 'egy', seed: 1903 });
  ensureExtendedState(E); E.year = 2026; E.month = 3; E.player.age = 30; E.money.cash = 1e9;
  const eplot = buyPlot(E, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 }).plot;
  const ep = startProject(E, eplot.id, { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' }).project;
  ep.permitMonthsLeft = 0; E.year = 1970;
  const eCash = E.money.cash;
  const refused = sellOffPlan(E, ep.id);
  assert.equal(refused.ok, false);
  assert.match(refused.msg, /not offered here in 1970.*start in 1985.*modelled/);
  assert.equal(E.money.cash, eCash, 'refused sale moves no money');
  assert.equal((ep.offPlan || []).length, 0);

  /* Abandon refunds the buyer in full but charges only cash received. */
  const A = createNewLifeState({ country: 'jpn', seed: 5 });
  ensureExtendedState(A); A.year = 2026; A.month = 3; A.player.age = 30; A.money.cash = 1e12;
  const aplot = buyPlot(A, { country: 'jpn', era: 2026, city: 'tokyo', sizeSqm: 600, floors: 5 }).plot;
  const ap = startProject(A, aplot.id, { unitTypeId: 'apartment', buildKind: 'apartments', contractor: 'standard' }).project;
  ap.permitMonthsLeft = 0;
  const aq = offPlanQuote(A, ap);
  assert.ok(sellOffPlan(A, ap.id).ok);
  const aCash = A.money.cash;
  const ab = abandonBuild(A, ap);
  assert.equal(ab.refund, aq.price, 'buyer refunded the whole price');
  assert.equal(ab.refundCharged, aq.cashNow, 'developer charged only what arrived');
  assert.equal(ab.escrowBack, aq.escrow, 'escrow returns straight to the buyer');
  assert.equal(aCash - A.money.cash, aq.cashNow, 'cash charge is the quote');
}

/* 5. Subsidiary abroad: heavy year-one loss, quote honest (verify only). */
{
  const S = createNewLifeState({ country: 'egy', seed: 3 });
  ensureExtendedState(S); S.year = 2026; S.month = 3; S.money.cash = 1e12;
  const biz = { id: 'b1', name: 'Cafe', country: 'egy', level: 3, manager: { name: 'M' }, staff: [], dead: false };
  const q = internationalQuote(S, biz, 'usa');
  assert.ok(q.modelledResult < 0, 'modelled first-year result is a loss, printed as one');
  assert.equal(q.monthlyFixed, q.rent + q.managerWage + q.staffWages + q.other, 'monthly bill is whole');
  assert.equal(q.modelledResult, Math.round(q.expectedSales * 0.55) - q.monthlyFixed, 'result arithmetic is the printed arithmetic');
  const html = renderInternational(S, biz);
  assert.match(html, /modelled result −[\d,]+ EGP a month before tax\. An estimate, not a promise\./,
    'the loss is on the card, labelled modelled, not promised away');
}

console.log('ok weak24-d dynasty/construction');
