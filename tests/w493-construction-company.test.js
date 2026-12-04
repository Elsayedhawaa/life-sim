/* w493 — a construction company that actually builds.
   An office it rents with a crew limit, staff on its own payroll, crews drawn from that staff, gear per crew, a
   supplier that prices materials into the site, a company account separate from the player's cash, and a refusal
   that names the missing piece. Also the Real Estate tab reading the same company state as the company card. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { buyPlot, startProject, advancePropertyDevelopment } from '../src/systems/propertyDev.js';
import {
  rollTenders, bidTender, bidOdds, tickJobs, tickSiteGear, tickCompanyMonth, companyStatement,
  reputationBand, TENDER_SCOPES, tenderRequirement, companyShortfall, recoveryOptions, companyRunway, companyValuation, ownerStake,
  sellAllGear, cutWages, closeCompany, gearSalePrice, lastResortTerms, takeLastResortLoan, coverCompanyShortfall, companyHealth, jobHealth, yearAhead, nextActions, rollApplicants, hireApplicant,
  ensureConstruction, moveIntoCompany, moveOutOfCompany, hireSiteStaff, fireSiteStaff, formCrew, disbandCrew,
  crewFormBlocker, siteCapacityBlocker, projectBlocker, accountBalance, siteBase, gearCoverage, buySiteGear, setSupplier, BASE_CREWS,
  materialsForProject, settleCompanyAccountMonth, supplierFor, staffCap
} from '../src/systems/companyConstruction.js';
import { getMarket, constructionFor } from '../src/data/propertyMarket.js';
import { formatMoney } from '../src/data/countries.js';
import { renderSiteTabHtml, renderPropertyCompaniesHtml } from '../src/ui/companyConstructionView.js';
import { businessLoanTerms } from '../src/systems/businessLoans.js';

function fresh() {
  const S = createNewLifeState({ country: 'egy', seed: 493 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.player.age = 30; S.money.cash = 1e9;
  return S;
}

function constructionCompany(S, name = 'Hawaa Contracting') {
  const b = createBusiness(S, 'enterprise_construction', name, { mode: 'full_time' }).biz;
  companyAction(S, b, 'niche', '0');
  b.enterprise.stage = 'trading';
  ensureConstruction(S, b);
  return b;
}

const S = fresh();
const b = constructionCompany(S);
/* v581 removed the home office. A new company opens in the smallest rented unit of its own trade, which for a builder
   is the workshop yard, and that unit runs one crew on site. This block used to assert that a home office ran none.
   v624 - the unit keeps its own name: the workshop family's small unit is called "Small yard", and the rung only
   decides the crew allowance, so this line no longer expects the ladder's legacy word "Trade workshop". */
assert.equal(siteBase(b).label, 'Small yard', 'the opening unit keeps the name it was rented under');
assert.equal(siteBase(b).crews, 1, 'the trade workshop it opens in runs one crew on site');
/* v498: space limits how many crews can be ON SITE at once, never whether a crew can exist. */
assert.notEqual((crewFormBlocker(S, b) || {}).code, 'base', 'forming a crew is never refused for want of a base');
assert.equal(siteCapacityBlocker(S, b), null, 'the workshop can put its one crew on site');

/* The company account is its own book: money only crosses when the player moves it. */
const cashBefore = S.money.cash;
{const _r=moveIntoCompany(S, b, 30e6);assert.ok(_r.ok,"moveIntoCompany(S, b, 30e6) refused: "+_r.msg);}
assert.equal(S.money.cash, cashBefore - 30e6, 'the player paid for the deposit');
assert.equal(accountBalance(b), 30e6, 'the company holds it');

/* The base is rented through the company's premises, and it is what limits crews. */
/* the company already opened in the workshop yard (rung 1), so this takes the next size up, which holds two crews */
assert.ok(companyAction(S, b, 'premises', '').ok, 'took the next size of base');
assert.equal(siteBase(b).level, 2, 'the base moved up one rung');
assert.equal(siteBase(b).crews, 2, 'the next size up holds two crews');
assert.ok(siteBase(b).rent > 0, 'the base costs rent every month');

/* Gear: a crew needs tools and a machine, and it is paid from the company account. */
const beforeGear = accountBalance(b);
{const _r=buySiteGear(S, b, 'tools', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'tools', 'standard', false) refused: "+_r.msg);}
{const _r=buySiteGear(S, b, 'machine', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'machine', 'standard', false) refused: "+_r.msg);}
assert.ok(accountBalance(b) < beforeGear, 'gear came out of the company account, not personal cash');
assert.equal(gearCoverage(b).crews, 1, 'one crew is covered by gear');

/* Staff: engineers, workers and a supervisor on the company payroll. */
const beforeHire = accountBalance(b);
for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, role);
/* v624: a company launches with the owner and nobody else - the launch card prices it with no wage bill and the Team
   tab is where it hires - so the five hires are the whole roster. Until v624 the launch path seeded a six-person
   opening roster the card never quoted (and charged no wages for on the card), which is why this read 11. */
assert.equal(b.staff.length, 5, 'the five hires, and nobody the launch never quoted');
assert.ok(accountBalance(b) < beforeHire, 'onboarding came out of the company account');
assert.equal(crewFormBlocker(S, b), null, 'a base, people and gear make a crew possible');
const crew = formCrew(S, b).crew;
assert.equal(crew.workerIds.length, 3);
/* v498: a second crew is refused for want of people, not for want of space, and the workshop can still run its one
   crew on site. Space only stops another crew going ON SITE. */
assert.equal(crewFormBlocker(S, b).code, 'staff', 'a second crew is refused for people, not for space');
assert.equal(siteCapacityBlocker(S, b), null, 'the workshop can run its one crew on site');

/* A plot built by the company: the instalments land in its account and materials come out of it. */
const plot = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5 }).plot;
assert.equal(projectBlocker(S, b, plot), null);
const market = getMarket('egy', 2026, 'alexandria');
const materials = materialsForProject(S, { country: 'egy', era: 2026, cityId: 'alexandria', buildArea: 3000, totalMonths: 11 }, 'merchant');
assert.equal(materials.perSqm, constructionFor(market).perSqm, 'materials are priced off the sourced construction cost');
assert.equal(materials.total, Math.round(constructionFor(market).perSqm * 3000 * 0.55), 'materials are the labelled share of that cost');
const cheaper = materialsForProject(S, { country: 'egy', era: 2026, cityId: 'alexandria', buildArea: 3000, totalMonths: 11 }, 'bulk');
assert.ok(cheaper.total < materials.total, 'a cheaper supplier really lowers the materials bill');

const start = startProject(S, plot.id, { unitTypeId: 'apartment', builder: { companyId: b.id } });
assert.ok(start.ok, start.msg);
const project = S.propertyDev.projects[0];
assert.equal(project.companyId, b.id);
assert.equal(project.crewId, crew.id, 'the crew is on the site');
assert.equal(crew.projectId, project.id);

/* A second site cannot start: the only crew is already on one. */
const plot2 = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 400, floors: 3 }).plot;
const second = startProject(S, plot2.id, { unitTypeId: 'apartment', builder: { companyId: b.id } });
assert.equal(second.ok, false);
/* v498: the refusal names the base's one-crew limit first, which is the real reason the second site cannot start. */
assert.match(second.msg, /on site at a time|no free crew/, 'the refusal says the workshop runs one crew at a time and it is already on a site');

/* Run the build: each month the instalment is banked in the company account and materials leave it. */
/* THE CLOCK RUNS. This loop used to call advancePropertyDevelopment without moving the calendar, so every pass was the
   same month: the supplier's delivery roll answered "late" in that month every time and the build never took an
   instalment. A build is 6 + floors months (11 here, and 11 on his own El Rehab Court), so the loop moves the month the
   way the game does and the guard is the horizon, not the duration. */
let guard = 0, lateDeliveries = 0;
while (!project.done && guard < 40) {
  S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; }
  advancePropertyDevelopment(S); guard++;
  if (project.stalled && project.stalled.code === 'delivery') lateDeliveries += 1;
}
assert.equal(project.totalMonths, 11, 'a five-floor build is 6 + 5 months');
/* v624 - THE BUILD TAKES ITS STATED WORKING MONTHS. A late delivery is a month the site waits: no instalment is taken
   and no materials are charged, so the calendar runs past eleven without the build being slower. This line used to
   demand guard <= 11, which held only while the world's supplier roll happened to bring no late delivery at all - the
   launch fix changed how many numbers the world draws at a launch, and three late deliveries landed in this seed. */
assert.equal(guard - lateDeliveries, project.totalMonths, `the build takes its ${project.totalMonths} working months, not the horizon (took ${guard}, ${lateDeliveries} waiting on a late delivery)`);
assert.ok(project.done, 'the company finishes the build');
assert.equal(S.propertyDev.units.length, project.unitsPlanned, 'the units hand over');
assert.ok(accountBalance(b) > 0, 'the company account kept its margin');
assert.ok(project.companyPaid > 0 && project.materialsPaid > 0, 'the project records what it received and what it spent');
assert.equal(crew.projectId, null, 'the crew comes off the site when the build is handed over');
assert.ok(S.propertyDev.units.every(u => u.projectId === project.id));

/* The company account is separate: taking money out returns it to the player's own cash. */
const beforeOut = S.money.cash;
const balance = accountBalance(b);
{const _r=moveOutOfCompany(S, b, 1000000);assert.ok(_r.ok,"moveOutOfCompany(S, b, 1000000) refused: "+_r.msg);}
assert.equal(S.money.cash, beforeOut + 1000000, 'money taken out reaches the player');
assert.equal(accountBalance(b), balance - 1000000);
assert.equal(moveOutOfCompany(S, b, balance * 10).ok, false, 'the company cannot pay out more than it holds');

/* Firing pays severance from the company account. */
const worker = b.staff.find(e => e.role === 'worker');
const beforeFire = accountBalance(b);
{const _r=fireSiteStaff(S, b, worker.id);assert.ok(_r.ok,"fireSiteStaff(S, b, worker.id) refused: "+_r.msg);}
assert.ok(accountBalance(b) < beforeFire, 'severance came out of the company account');

/* A month the account cannot cover is arrears in words, not a personal bill. */
const pl = { net: -50e6, revenue: 0, costs: 50e6 };
const settled = settleCompanyAccountMonth(S, b, pl);
assert.equal(settled.balance, 0);
assert.ok(settled.arrears > 0, 'the shortfall is recorded');

/* A company with no office refuses a site and says so, and a company that is not a construction company refuses too. */
const officeLevel = b.enterprise.office;
const premisesLabel = b.premises.label;
/* v498: the premises label and the allowance are forced to agree on read. A stale save holding "Contractor yard"
   with office still 1 is read at the yard's allowance, not the office's, so a player who paid for the space keeps it. */
b.enterprise.office = 1;
assert.equal(siteBase(b).level, officeLevel, 'the bigger of the label and the level wins');
assert.equal(b.enterprise.office, officeLevel, 'the stored level is written back to agree with the label');
assert.equal(b.premises.label, premisesLabel, 'and the label stays what the player rented');
/* v624 - RUNG 0 HOLDS ONE CREW. A legacy home-office save is read at rung 0, so it now runs one crew on site instead
   of none: a business that opens unable to work is a broken start, and v581 removed the home office as a place to
   trade. Rung 0 is otherwise dead for construction, and the base no longer refuses a site on its own. */
b.enterprise.office = 0;
b.premises.label = 'Home office';
assert.equal(siteBase(b).crews, BASE_CREWS[0], 'a rung-0 base runs the crew the ladder allows');
assert.notEqual((projectBlocker(S, b, plot2) || {}).code, 'base', 'the base no longer refuses a site on its own');
b.enterprise.office = officeLevel;
b.premises.label = premisesLabel;
const other = createBusiness(S, 'enterprise_food', 'Cafe Not Building', { mode: 'full_time' }).biz;
assert.equal(projectBlocker(S, other, plot2).code, 'company');

/* One state, two doors: the company card's Site tab and the Real Estate tab print the same balance. */
ensureConstruction(S, b);
const shown = formatMoney(accountBalance(b), b.figuresCurrency || b.country || S.country);
assert.ok(renderSiteTabHtml(S, b).includes(shown), 'the company card shows the account balance');
assert.ok(renderPropertyCompaniesHtml(S).includes(shown), 'the Real Estate tab shows the same balance');
assert.ok(renderPropertyCompaniesHtml(S).includes('Hawaa Contracting'), 'the company is listed on the Real Estate tab');
assert.ok(renderPropertyCompaniesHtml(S).includes(`data-action="open-company" data-biz="${b.id}"`), 'and it opens from there');

/* Supplier choice is real: it changes what the site pays for materials. */
{const _r=setSupplier(S, b, 'bulk');assert.ok(_r.ok,"setSupplier(S, b, 'bulk') refused: "+_r.msg);}
assert.equal(supplierFor('bulk').priceIndex < 1, true);


/* ---- the company as a business, not a settings page ---- */

/* Named people carry a history: who they worked with and what happened to them. */
/* the workshop's roster comes before the hires, so take the last technician, which is one of the five hired here */
const engineer = b.staff.filter(e => e.role === 'technician').pop() || b.staff[0];
assert.ok(Array.isArray(engineer.history) && engineer.history.length, 'a worker carries their own history');
assert.match(engineer.history.map(h => h.text).join(' '), /Crew|Hired/, 'the history says what they did');

/* Every size of job is on the board whatever the company's standing, and every tender is a real area at the city
   price. What a job asks for is crews and working gear, never reputation. */
moveIntoCompany(S, b, 60e6);
rollTenders(S, b);
const board = b.construction.tenders;
assert.equal(board.length, TENDER_SCOPES.length, 'the whole board is offered, not a reputation slice of it');
assert.ok(board.every(t => t.price > 0 && t.area > 0), 'a tender is priced off the city construction cost');
assert.equal(reputationBand(10), 'New and unproven');
const bigJob = board.find(t => t.scope === 'compound');
const bigReq = tenderRequirement(S, b, bigJob);
assert.equal(bigReq.met, false, 'a job that takes four crews is not biddable from a one-crew yard');
assert.match(bigReq.line, /Needs 4 free crews/);
assert.doesNotMatch(bigReq.line, /reputation/i, 'the requirement is crews and gear, not standing');

/* Bidding needs a free crew and can be won or lost; a won job puts a crew on it and pays into the account. */
const freeCrew = b.construction.crews.find(c => !c.projectId);
assert.ok(freeCrew, 'the crew came off the last build');
/* THE BOARD IS DEALT FOR THE MONTH. The build above moved the calendar eleven months, so this deals the current board,
   and because a bid is a roll rather than a certainty it keeps bidding across the months a real player would, pricing
   10% under first because that is where the odds are best. The horizon is six months; a company that cannot win inside
   six months of bidding is the thing this test would want to know about. */
rollTenders(S, b);
const odds = bidOdds(S, b, (b.construction.tenders || []).filter(t => !t.taken)[0], 0);
assert.ok(odds.chance > 0 && odds.chance <= 0.9, 'a bid has a real chance');
let won = null;
for (let attempt = 0; attempt < 6 && !won; attempt++) {
  rollTenders(S, b);
  for (const t of (b.construction.tenders || []).filter(t => !t.taken)) {
    for (const d of [0.1, 0.05, 0]) {
      const bid = bidTender(S, b, t.id, d);
      if (bid.ok && bid.won) { won = bid.job; break; }
      if (bid.ok) break; /* a lost bid on this tender closes it for the month */
    }
    if (won) break;
  }
  if (!won) { S.month += 1; if (S.month > 12) { S.month = 1; S.year += 1; } }
}
assert.ok(won, 'a bid wins at some price with a free crew');
assert.equal(freeCrew.projectId, won.id, 'the crew is on the won job');
assert.ok(b.construction.reputation > 35, 'winning lifts reputation');

/* The won job runs month by month: money in from the client, materials out, and it can be hit by a real problem. */
const before = accountBalance(b);
tickJobs(S, b);
assert.ok(won.paid > 0 && won.materialsPaid > 0, 'the job paid the company and bought materials');
assert.notEqual(accountBalance(b), before, 'the account moved with the job');

/* Gear records the hours it runs and when it is due a service. */
const lot = b.equipment.lots[0];
const hoursBefore = Number(lot.hours) || 0;
tickSiteGear(S, b);
assert.ok((Number(lot.hours) || 0) > hoursBefore, 'gear records the hours it runs');

/* The month's statement reads like a report: real lines and one sentence built from them. */
tickCompanyMonth(S, b, { revenue: 4e6, wages: 900000, rent: 6000, other: 50000, tax: 120000, net: 2924000 });
const statement = companyStatement(S, b);
assert.ok(statement && statement.line.includes('kept') || statement.line.includes('short'), 'the month has a written line');
assert.ok(statement.revenue === 4000000 && statement.wages === 900000, 'the statement carries the real lines');


/* ---- the dashboard reads the company, it does not decorate it ---- */
const health = companyHealth(S, b);
assert.ok(['growing', 'stable', 'struggling', 'crisis'].includes(health.word), 'the company has a health word');
assert.ok(health.why.length > 10, 'and a sentence saying why');

const ahead = yearAhead(S, b);
assert.match(ahead.line, /^A guess from the work on the books today/, 'the projection says it is a guess');
assert.match(ahead.line, /are not in it\.$/, 'and says what is not in it');
assert.equal(typeof ahead.net, 'number');

const todo = nextActions(S, b);
assert.ok(Array.isArray(todo), 'there is a what-to-do-next list');
assert.ok(todo.every(x => x.text && x.label && x.action), 'every item names a fix and carries a button');

/* applicants are real records with a name and a wage, and hiring one is a real hire */
const pool = rollApplicants(S, b);
const role = Object.keys(pool).find(r => (pool[r] || []).length);
assert.ok(role, 'somebody applied for a job this month');
const applicant = pool[role][0];
const staffBefore = b.staff.length;
const accountBefore = accountBalance(b);
moveIntoCompany(S, b, 5e6);
const hired = hireApplicant(S, b, role, applicant.id);
assert.ok(hired.ok, 'an applicant can be hired: ' + hired.msg);
assert.equal(b.staff.length, staffBefore + 1, 'the applicant joined the staff');
assert.equal(b.staff[b.staff.length - 1].name, applicant.name, 'the person hired is the one on the card');
assert.ok(accountBalance(b) <= accountBefore + 5e6 - applicant.wageLocal, 'onboarding came out of the company account');
assert.ok(!(rollApplicants(S, b)[role] || []).some(a => a.id === applicant.id), 'the applicant is no longer on the list');

/* a running job has a health word built from what it has paid and what it has used */
const runningJob = b.construction.jobs.find(j => !j.done);
if (runningJob) {
  const jh = jobHealth(S, b, runningJob);
  assert.ok(['on budget', 'thin margin', 'losing money'].includes(jh.word), 'the job has a health word');
  assert.ok(jh.cost >= 0 && jh.paid >= 0, 'and the numbers behind it');
}


/* a company that cannot cover its month is told the shortfall and given the fix in the button */
const shortBefore = accountBalance(b);
b.construction.treasury.balance = 0;
b.construction.treasury.arrears = 3500;
b.construction.treasury.history = [{ year: S.year, month: S.month, revenue: 0, wages: 67000, rent: 6000, other: 8540, tax: 0, materials: 0, contractIn: 0, investor: 0, net: -81540, balance: 0, arrears: 0 }].concat(b.construction.treasury.history || []);
const fixes = nextActions(S, b);
const topup = fixes.find(x => x.code === 'topup');
assert.ok(topup, 'a short account produces a top-up item');
assert.equal(topup.amount, 3500, 'the amount is the unpaid wages and bills, not the month twice');
assert.equal(topup.action, 'cc-topup', 'and the button moves the money in');
assert.ok(['struggling', 'crisis'].includes(companyHealth(S, b).word), 'the health word says the account cannot carry the month');
assert.notEqual(companyHealth(S, b).word, 'growing', 'and never calls a short company healthy');


/* ---- a top-up pays the arrears down, clears the card, and cannot be paid twice ---- */
{
  /* this section is about the arrears ladder, so the site is cleared first: a job on site asks for its own materials on
     a card of its own, which would make a second press look like the same debt paid twice */
  b.construction.jobs = [];
  const t = b.construction.treasury;
  t.balance = 0;
  t.arrears = 3500;
  t.arrearsMonths = 1;
  t.history = [{ year: S.year, month: S.month, revenue: 0, wages: 3500, rent: 0, other: 0, tax: 0, materials: 0, contractIn: 0, investor: 0, net: -3500, balance: 0, arrears: 3500 }].concat(t.history || []);
  assert.equal(companyShortfall(S, b).needed, 3500, 'the shortfall is the unpaid wages and bills');
  const card = nextActions(S, b).find(x => x.code === 'topup');
  assert.ok(card && card.amount === 3500, 'the card asks for exactly what is owed');
  const cashBefore = Number(S.money.cash) || 0;
  const paid = coverCompanyShortfall(S, b);
  assert.ok(paid.ok, 'the top-up goes through: ' + paid.msg);
  assert.equal(t.arrears, 0, 'the arrears are paid down');
  assert.equal(t.balance, 0, 'the money went to the people it was owed to, not into the account');
  assert.equal(Number(S.money.cash), cashBefore - 3500, 'the player paid exactly the debt, not more');
  /* the arrears card is gone. A job on site still asks for its own materials on a card of its own, which is a different
     debt and says what it is for, so this reads the arrears card by its amount rather than the code alone. */
  assert.equal(companyShortfall(S, b).owed, 0, 'nothing is owed once the debt is paid');
  assert.ok(!nextActions(S, b).some(x => x.code === 'topup' && x.amount === 3500), 'the arrears card is gone once the money covers it');
  assert.notEqual(companyHealth(S, b).word, 'crisis', 'and the health word recovers with it');

  /* a second press cannot pay the same debt twice */
  const cashAfter = Number(S.money.cash);
  const again = coverCompanyShortfall(S, b);
  assert.equal(again.ok, false, 'a second press is refused');
  assert.equal(Number(S.money.cash), cashAfter, 'and takes no money');
  assert.equal(t.arrears, 0, 'the arrears stay cleared');
}


/* ---- the recovery ladder: every way out, with its cost, and none of them a dead end ---- */
{
  const t = b.construction.treasury;
  moveIntoCompany(S, b, 2e6);
  t.balance = 0; t.arrears = 3500; t.arrearsMonths = 1;
  t.history = [{ year: S.year, month: S.month, revenue: 0, wages: 3500, rent: 0, other: 0, tax: 0, materials: 0, contractIn: 0, investor: 0, net: -3500, balance: 0, arrears: 3500 }].concat(t.history || []);
  const ladder = recoveryOptions(S, b);
  const codes = ladder.map(x => x.code);
  ['topup', 'cut', 'sell-gear', 'loan', 'close'].forEach(c => assert.ok(codes.includes(c), 'the ladder offers ' + c));
  ladder.forEach(x => assert.ok(x.label && x.text && x.action, x.code + ' names its cost and its button'));
  assert.match(ladder.find(x => x.code === 'loan').text, /a month for \d+ months/, 'the loan states its monthly payment and term');

  /* the owner's own cash inside the company is tracked separately from the company's money */
  const stake = ownerStake(S, b);
  assert.ok(stake.paidIn > 0 && stake.inside >= 0, 'the stake counts what the owner put in');

  /* selling the gear puts real money in the account and leaves nothing to work with */
  const before = accountBalance(b);
  const sold = sellAllGear(S, b);
  assert.ok(sold.ok, 'gear sells: ' + sold.msg);
  assert.ok(accountBalance(b) > before, 'the account took the money');
  assert.equal((b.equipment.lots || []).filter(l => !l.leased).length, 0, 'and no owned gear is left');

  /* a wage cut saves money and costs morale */
  const payrollBefore = b.staff.reduce((n, e) => n + (Number(e.wageLocal) || 0), 0);
  const moraleBefore = b.staff.map(e => Number(e.morale) || 0).reduce((a, c) => a + c, 0);
  const cut = cutWages(S, b, 0.1);
  assert.ok(cut.ok && cut.saved > 0, 'a wage cut saves money');
  assert.ok(b.staff.reduce((n, e) => n + (Number(e.wageLocal) || 0), 0) < payrollBefore, 'the payroll is smaller');
  assert.ok(b.staff.map(e => Number(e.morale) || 0).reduce((a, c) => a + c, 0) < moraleBefore, 'and morale fell');

  /* the valuation is labelled and the liquidation figure is plainly worse */
  const val = companyValuation(S, b);
  assert.ok(val.value >= val.liquidation, 'the company is worth at least what its parts fetch');
  assert.equal(val.multiple, val.kept > 0 ? 24 : 0, 'the multiple is stated');

  /* closing really closes: staff gone, debt gone, a dated line in the record */
  const closed = closeCompany(S, b);
  assert.ok(closed.ok, 'the company closes: ' + closed.msg);
  assert.equal(b.dead, true, 'it is closed');
  assert.equal((b.staff || []).length, 0, 'nobody is left on the payroll');
  assert.equal(b.construction.treasury.arrears, 0, 'the debt is settled or written off');
  assert.ok((b.construction.log || []).some(l => /Closed in/.test(l.text)), 'the record says what happened and when');
}


/* ---- a closed company reads as closed, and the last-resort loan is a real way out ---- */
{
  const t2 = b.construction.treasury;
  t2.balance = 0; t2.arrears = 3500;
  t2.history = [{ year: S.year, month: S.month, revenue: 0, wages: 3500, rent: 0, other: 0, tax: 0, materials: 0, contractIn: 0, investor: 0, net: -3500, balance: 0, arrears: 3500 }].concat(t2.history || []);
  const rungs = recoveryOptions(S, b);
  const bank = rungs.find(x => x.code === 'loan');
  assert.ok(bank.requirement && bank.requirement.what === 'credit', 'the bank rung states its requirement');
  assert.match(bank.text, /needs credit \d+; yours is \d+/, 'and puts the player\'s number beside it');
  const last = rungs.find(x => x.code === 'loan-last');
  assert.ok(last, 'there is a lender of last resort');
  assert.match(last.text, /No credit check/, 'it says it takes anyone');
  const lt = lastResortTerms(S, 3500);
  const bt = { rate: businessLoanTerms(S, 3500, { typeId: b.typeId }).annualRate };
  assert.ok(lt.annualRate > bt.rate, 'the last resort costs more than the bank');
  assert.equal(lt.months, 12, 'and runs for a shorter term');
  assert.ok(lt.total > lt.amount, 'the total repayment is stated and is more than the loan');

  /* taking it clears the arrears and leaves a loan on the books */
  const paid = takeLastResortLoan(S, b);
  assert.ok(paid.ok, 'the last-resort loan goes through: ' + paid.msg);
  assert.equal(b.construction.treasury.arrears, 0, 'the arrears are cleared');
  assert.ok((S.money.loans || []).some(l => l.lastResort), 'and the loan is on the books');
}

{
  /* close it, then read the card the player sees */
  closeCompany(S, b);
  const html = renderSiteTabHtml(S, b);
  assert.match(html, /is closed/, 'the card says the company is closed');
  assert.match(html, /Closed in \w+ \d{4}/, 'with the month and year it closed');
  assert.match(html, /written off/, 'and what was written off');
  assert.ok(!/What to do next/.test(html), 'no what-to-do-next for a closed company');
  assert.ok(!/Health/.test(html), 'and no health score');
  assert.ok(!/Profit/.test(html), 'and no profit line');
}

console.log('Construction company: base with a crew limit, payroll from the company account, crews, gear, supplier-priced materials, company cash separate from personal cash, refusals that name the missing piece, and one company state on two tabs.');
