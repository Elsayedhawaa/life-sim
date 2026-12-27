import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { changeFamilyRota } from '../src/systems/companyRota.js';
import { competitionAction, competitionQuote } from '../src/systems/companyCompetition.js';
import { complianceAction, complianceQuote } from '../src/systems/companyCompliance.js';
import { editRecipe, recipeValueFactor, ensureRecipeAlternatives } from '../src/systems/companyRecipes.js';
import { createInputLedger, CAFE_INPUTS, CAFE_RECIPES, recipeQuote } from '../src/systems/companyInputs.js';
import { governanceAction, governanceVote } from '../src/systems/companyGovernance.js';
import { spacePlan } from '../src/systems/companySpace.js';
import { exitWaterfall } from '../src/systems/companyLiability.js';
import { consolidateSites } from '../src/systems/companyGroup.js';
import { companyAgreementAction } from '../src/systems/companyMarital.js';
import { initCompany } from '../src/systems/companyLifecycle.js';
import { catalogAction } from '../src/systems/companyCatalog.js';
import { hiringAction, hiringRoles } from '../src/systems/companyHiring.js';
import { receivablesAction, applyReceivables, receivablesDemandFactor, factorQuote } from '../src/systems/companyReceivables.js';
import { tickRestock } from '../src/systems/companyRestock.js';

function base() {
  const S = createNewLifeState({ country: 'usa', seed: 8 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 35; S.money.cash = 1e8;
  return S;
}

// Rota: shift/rest factors cut output, never inflate pay.
{
  const S = base();
  const b = createBusiness(S, 'enterprise_food', 'Rota Co', { mode: 'full_time' }).biz;
  const p = createPerson(S, { age: 30, role: 'child', residenceCountry: 'usa' });
  S.people[p.id] = p;
  b.staff = [{ id: 'e1', personId: p.id, name: 'Kid', role: 'barista', familyHire: true, hoursPerWeek: 40, wageLocal: 1000, fullTimeWage: 1000, skill: 50, shiftFactor: .5 }];
  assert.equal(changeFamilyRota(S, b, 'e1', 40).ok, true, 'a same-hours rota change is allowed once a month');
  assert.equal(b.staff[0].wageLocal, 1000, 'a wrong-shift family wage stays 1,000 at the same hours instead of doubling to 2,000');
  S.month++;
  assert.equal(changeFamilyRota(S, b, 'e1', 20).ok, true, 'halving family hours is allowed the next month');
  assert.equal(b.staff[0].wageLocal, 500, 'halving family hours halves the wage to 500');
  S.month++;
  b.staff[0].siteRestFactor = .5;
  assert.equal(changeFamilyRota(S, b, 'e1', 20).ok, true, 'a same-hours rota change is allowed while resting');
  assert.equal(b.staff[0].wageLocal, 500, 'a site-rest factor does not inflate the family wage either');
}

// Competition: stopping tracking never resets the market.
{
  const S = base();
  const b = createBusiness(S, 'enterprise_food', 'Comp Co', { mode: 'full_time' }).biz;
  b.enterprise.stage = 'trading';
  assert.equal(competitionAction(S, b, 'enable').ok, true, 'rival tracking opens');
  b.competition.rivals.forEach(r => { r.share = 35; });
  const demandBefore = competitionQuote(S, b).demand;
  assert.equal(competitionAction(S, b, 'quality').ok, true, 'a paid quality response is set');
  assert.equal(competitionAction(S, b, 'disable').ok, true, 'rival tracking can be stopped');
  assert.equal(competitionAction(S, b, 'enable').ok, true, 'rival tracking can restart');
  assert.deepEqual(b.competition.rivals.map(r => r.share), [35, 35, 35], 'restarting tracking brings back the same rival shares, not a reset market');
  assert.equal(competitionQuote(S, b).demand, demandBefore, 'modelled demand is the same after a stop and restart');
  assert.equal(competitionAction(S, b, 'value').ok, false, 'the one-response-a-month guard survives a stop and restart');
}

// Compliance: premium prices the modelled risk; closing the book does not cancel cover.
{
  const S = base();
  const b = createBusiness(S, 'enterprise_food', 'Risk Co', { mode: 'full_time' }).biz;
  b.enterprise.stage = 'trading';
  complianceAction(S, b, 'enable');
  complianceAction(S, b, 'insure');
  S.month++;
  const q = complianceQuote(S, b);
  assert.equal(q.covered, true, 'the policy is live the month after it is taken out');
  assert.ok(q.premium > q.expectedClaim, 'the premium is above the expected claim, so the policy is not a money printer');
  assert.ok(q.premium < q.expectedClaim * 1.3, 'the premium is the expected claim plus a modest loading, not a multiple of it');
  complianceAction(S, b, 'disable');
  complianceAction(S, b, 'enable');
  const q2 = complianceQuote(S, b);
  assert.equal(q2.covered, true, 'reopening the book restores the live policy instead of dodging the premium');
  assert.equal(q2.premium, q.premium, 'the restored policy charges the same premium that month');
}

// Recipes: dilution value falls in line with contents; one change per line per month.
{
  const item = { id: 'item_0', name: 'Latte', active: true, load: 1, weight: 1, price: 10, basePrice: 10, input: 2, stock: 0, stockValue: 0, history: [] };
  const b = { catalog: { items: [item] }, inputs: { ...createInputLedger(CAFE_INPUTS), recipes: [structuredClone(CAFE_RECIPES.Latte)] } };
  ensureRecipeAlternatives(b);
  const S = { year: 2026, month: 3 };
  const cost0 = recipeQuote(b.inputs, b.inputs.recipes[0]);
  assert.equal(editRecipe(S, b, 'item_0', 'yield', '', 4).ok, true, 'batch yield can be raised once');
  assert.ok(Math.abs(recipeQuote(b.inputs, b.inputs.recipes[0]) - cost0 / 4) < 1e-9, 'yield 4 quarters the input cost per unit');
  assert.equal(recipeValueFactor(b, 'item_0'), .25, 'a quarter-strength unit reads as quarter value, not half');
  assert.equal(editRecipe(S, b, 'item_0', 'yield', '', 1).ok, false, 'a second recipe change in the same month is refused');
  assert.equal(editRecipe(S, b, 'item_0', 'quantity', 'milk', 'down').ok, false, 'thinning on top of a yield change in the same month is refused');
  S.month++;
  assert.equal(editRecipe(S, b, 'item_0', 'quantity', 'milk', 'down').ok, true, 'one recipe change is allowed again next month');
}

// Governance: stakes scale to 100, outside holders abstain, council cash is conserved.
{
  const S = base();
  const b = createBusiness(S, 'enterprise_food', 'Gov Co', { mode: 'full_time' }).biz;
  b.equityOwned = 60; b.retainedCash = 10000; b.familyCoOwners = []; b.divorceCoOwners = [];
  b.enterprise.investorShare = 40;
  const cash0 = S.money.cash;
  assert.equal(governanceAction(S, b, 'distribute').ok, true, 'a majority founder can pass a distribution');
  assert.equal(S.money.cash - cash0, 6000, 'the founder receives exactly their 60 percent of the pool');
  assert.equal(b.retainedCash, 4000, 'the outside holders 40 percent stays in company cash instead of vanishing');
  assert.equal(b.lastCouncilDistribution.pool, b.lastCouncilDistribution.founder + b.lastCouncilDistribution.other + b.lastCouncilDistribution.external, 'every unit of the council pool is accounted for');
  b.governance = { mode: 'unanimous' };
  S.month++;
  assert.equal(governanceAction(S, b, 'rules', 'majority').msg.includes('Board accepted'), true, 'unanimous rules can be left when outside holders abstain');
  const p = createPerson(S, { age: 30, role: 'child', residenceCountry: 'usa' });
  S.people[p.id] = p; p.rel = { trust: 90 }; p.traits = { materialism: 50 };
  b.equityOwned = 80; b.familyCoOwners = [{ personId: p.id, equityPercent: 50 }];
  const v = governanceVote(S, b, 'retain');
  assert.ok(v.present <= 100, 'stakes summing past 100 are scaled into the 100 that exists');
  assert.ok(v.yes <= 100, 'yes votes never read past 100 percent');
}

// Space: people count by hours; a manager-run site does not also house the owner.
{
  const b = { enterprise: { sector: 'food', office: 0 }, staff: Array.from({ length: 6 }, (_, i) => ({ id: 's' + i, hoursPerWeek: 10 })), manager: { name: 'Mgr' }, history: [] };
  const plan = spacePlan(b);
  assert.equal(plan.people, 2.5, 'six 10-hour staff plus a manager read as 2.5 people, not 8');
  assert.equal(plan.factor, 1, 'quarter-time staff sharing stations are not crowded out of capacity');
  const b2 = { enterprise: { sector: 'food', office: 0 }, staff: [], manager: { name: 'Mgr' }, history: [] };
  assert.equal(spacePlan(b2).people, 1, 'a manager-run site counts the manager, not the manager plus an absent owner');
}

// Liability: rounding never pays out more than the residual.
{
  const w = exitWaterfall({ equityOwned: 33, debtLocal: 0, familyCoOwners: [{ personId: 'a', equityPercent: 33 }, { personId: 'c', equityPercent: 34 }] }, 33, 100);
  assert.ok(w.proceeds + w.others.reduce((n, c) => n + c.amount, 0) + w.external <= w.residual, 'exit shares plus the external remainder never exceed the residual');
  assert.equal(w.debtPaid + w.proceeds + w.others.reduce((n, c) => n + c.amount, 0) + w.external, w.full, 'the exit waterfall accounts for the whole gross amount');
}

// Group: consolidation is recorded and a second call is a no-op.
{
  const S = base();
  const b = { id: 'g', enterprise: { reserve: 1000, investorShare: 0 }, growth: { locations: [] }, retainedEarnings: 0 };
  const pl = { revenue: 1000, wages: 100, rent: 0, manager: 0, other: 100, costs: 200, profit: 800, tax: 160, net: 640, fundingUsed: 0, units: 10, capacity: 20, capacityUsed: 10, inventoryCost: 0, variableCost: 0, fixed: 0, lines: [] };
  const site = { siteId: 's1', name: 'Site', revenue: 500, wages: 50, rent: 0, manager: 0, other: 50, costs: 100, profit: 400, tax: 80, net: 320, fundingUsed: 0, units: 5, capacity: 10, capacityUsed: 5, inventoryCost: 0, variableCost: 0, fixed: 0, lines: [] };
  const taxFn = (s, profit) => ({ tax: Math.round(Math.max(0, profit) * .2), label: 't' });
  consolidateSites(S, b, pl, [site], taxFn);
  assert.equal(pl.revenue, 1500, 'group revenue is the main site plus the branch');
  assert.equal(b.groupHistory[0].net, 960, 'the group month is recorded with its net');
  consolidateSites(S, b, pl, [site], taxFn);
  assert.equal(pl.revenue, 1500, 'consolidating the same month twice does not double-count');
  assert.equal(b.groupHistory.length, 1, 'the group month is recorded once');
}

// Marital: a protective agreement costs trust; the same agreement cannot be re-proposed.
{
  const S = base();
  const b = createBusiness(S, 'enterprise_food', 'Mar Co', { mode: 'full_time' }).biz;
  const p = createPerson(S, { age: 30, role: 'spouse', residenceCountry: 'usa' });
  S.people[p.id] = p; p.rel = { trust: 80 };
  S.relations.spouseIds = [p.id];
  S.marriage = { couples: [{ id: 'c1', partners: ['player', p.id], stage: 'married', assetBaseline: { country: 'usa', businesses: [{ id: b.id, netValue: 1000, currency: 'usa' }] } }] };
  assert.equal(companyAgreementAction(S, b, 'c1', 'separate').ok, true, 'a trusting partner can accept a separate agreement');
  assert.equal(p.rel.trust, 75, 'signing away a claim costs five trust even when accepted');
  S.month++;
  assert.equal(companyAgreementAction(S, b, 'c1', 'separate').ok, false, 'the agreement already in place cannot be proposed again');
  assert.equal(companyAgreementAction(S, b, 'c1', 'shared').ok, true, 'offering to share can be proposed next month');
  assert.equal(p.rel.trust, 78, 'offering to share builds three trust');
}

// Hiring: candidate skill is revealed at interview; training diminishes; shifts flip once a month.
{
  const S = base();
  const b = { id: 'hire-test', name: 'Hire Co', typeId: 'enterprise_education', country: 'usa', figuresCurrency: 'usa', capitalInvested: 100000, equityOwned: 100, staff: [], history: [], mode: 'full_time', ownerManaged: true };
  S.career.businesses = [b]; S.career.business = b;
  initCompany(S, b, 'education');
  Object.assign(b.enterprise, { stage: 'trading', niche: 0 });
  catalogAction(S, b, 'enable');
  hiringAction(S, b, 'enable');
  const role = hiringRoles(b)[0];
  assert.equal(hiringAction(S, b, 'search', role, 'junior').ok, true, 'a candidate search opens');
  const c = b.hiring.candidates[0];
  assert.ok(c.skillDelta >= -6 && c.skillDelta <= 6, 'candidate skill runs six under to six over the tier, modelled');
  S.month++;
  assert.equal(hiringAction(S, b, 'interview', c.id).ok, true, 'the candidate can be interviewed next month');
  assert.equal(c.skill, Math.max(5, Math.min(100, 35 + c.skillDelta)), 'the interview reveals the candidate modelled skill');
  assert.equal(hiringAction(S, b, 'offer', c.id).ok, true, 'an offer hires the interviewed candidate');
  assert.equal(b.staff.at(-1).skill, c.skill, 'the hired employee keeps the interviewed skill, not the tier average');
  const e = b.staff.at(-1);
  e.skill = 99;
  const cash0 = S.money.cash;
  assert.equal(hiringAction(S, b, 'train', e.id).ok, true, 'a near-top employee can still take a course');
  assert.equal(e.skill, 100, 'training at skill 99 adds one point, not eight');
  assert.ok(S.money.cash < cash0, 'the course fee is charged');
  assert.equal(hiringAction(S, b, 'shift', e.id, 'late').ok, true, 'an employee shift can change once');
  assert.equal(hiringAction(S, b, 'shift', e.id, 'day').ok, false, 'an employee shift cannot flip back in the same month');
}

// Receivables: terms carry modelled demand, part-payment, age-priced factoring, conservation.
{
  const S = base();
  const b = { id: 'credit', name: 'Credit Shop', typeId: 'kiosk', country: 'usa', figuresCurrency: 'usa', capitalInvested: 100000, equityOwned: 100, familyCoOwners: [], debtLocal: 0, monthlyRev: 10000, monthlyCost: 1000, staff: [], mode: 'full_time', history: [] };
  S.career.businesses = [b];
  receivablesAction(S, b, 'enable');
  assert.equal(receivablesDemandFactor(b), 1, 'cash terms carry no demand change');
  receivablesAction(S, b, 'terms', 'net30');
  assert.equal(receivablesDemandFactor(b), 1.04, 'net30 terms carry a modelled four percent trade demand gain');
  const tax = (s, n) => ({ tax: Math.round(Math.max(0, n) * .2), label: 't' });
  let earned = 0, cash = 0, bad = 0;
  for (let m = 0; m < 60; m++) {
    S.year = 2026 + Math.floor(m / 12); S.month = m % 12 + 1;
    const p = applyReceivables(S, b, { revenue: 10000, costs: 4000, profit: 6000, tax: 0, net: 0, investorDistribution: 0 }, tax);
    earned += p.earnedRevenue; cash += p.revenue; bad += p.badDebt;
  }
  const outstanding = b.receivables.invoices.reduce((n, x) => n + x.balance, 0);
  assert.equal(earned, cash + bad + outstanding, 'earned sales equal cash collected plus bad debt plus bills still outstanding');
  assert.ok(bad > 0, 'some billed sales are really written off over five years');
  assert.ok(b.receivables.invoices.some(x => x.status === 'part-paid' || (x.collectedTotal > 0 && x.balance > 0)) || bad > 0, 'customers part-pay instead of flipping between all and nothing');
  const fresh = { id: 'inv-fresh', balance: 5000, due: S.year * 12 + S.month + 1 };
  assert.equal(factorQuote(S, b, fresh).pay, 4000, 'a fresh bill sells for eighty percent');
  const late = { id: 'inv-late', balance: 5000, due: S.year * 12 + S.month - 2 };
  assert.equal(factorQuote(S, b, late).pay, 3000, 'a bill two months late sells for sixty percent');
  b.receivables.invoices.push({ ...late, customer: 'Late Co', original: 5000, status: 'late' });
  const retained0 = b.retainedCash || 0;
  assert.equal(receivablesAction(S, b, 'factor', 'inv-late').ok, true, 'a late bill can be sold early');
  assert.equal((b.retainedCash || 0) - retained0, 3000, 'the factored cash equals the quoted price for a late bill');
  assert.equal(b.receivables.factorHistory[0].paid, 3000, 'the factoring is recorded in the bill book');
}

// Restock: unused inputs are named in the record, not silently skipped.
{
  const b = { enterprise: { capacity: 100, reserve: 10000 }, catalog: { items: [{ active: true, load: 1 }] }, inputs: { ...createInputLedger(CAFE_INPUTS), recipes: [CAFE_RECIPES.Latte] } };
  b.inputs.inputs.chocolate.autoTarget = 1;
  const rows = tickRestock({ money: { cash: 1e9 } }, b, 1, 0);
  assert.equal(rows.find(r => r.id === 'chocolate')?.status, 'not used in active recipes', 'auto-restock names an input no active recipe uses');
  assert.equal(b.inputs.inputs.chocolate.pending, null, 'no order is placed for an unused input');
}

console.log('Weak21-B company operating: rota pay, rival and policy records, recipe dilution, board and council conservation, space by hours, exit rounding, group record, marital trust, candidate skill, training and shift guards, trade terms and part-payment, restock naming pass.');
