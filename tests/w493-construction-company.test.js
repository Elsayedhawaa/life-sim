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
  ensureConstruction, moveIntoCompany, moveOutOfCompany, hireSiteStaff, fireSiteStaff, formCrew, disbandCrew,
  crewFormBlocker, projectBlocker, accountBalance, siteBase, gearCoverage, buySiteGear, setSupplier,
  materialsForProject, settleCompanyAccountMonth, supplierFor, staffCap
} from '../src/systems/companyConstruction.js';
import { getMarket, constructionFor } from '../src/data/propertyMarket.js';
import { formatMoney } from '../src/data/countries.js';
import { renderSiteTabHtml, renderPropertyCompaniesHtml } from '../src/ui/companyConstructionView.js';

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
assert.equal(siteBase(b).crews, 0, 'a home office holds no crews');
assert.equal(crewFormBlocker(S, b).code, 'base', 'the refusal names the base first');

/* The company account is its own book: money only crosses when the player moves it. */
const cashBefore = S.money.cash;
assert.ok(moveIntoCompany(S, b, 30e6).ok);
assert.equal(S.money.cash, cashBefore - 30e6, 'the player paid for the deposit');
assert.equal(accountBalance(b), 30e6, 'the company holds it');

/* The base is rented through the company's premises, and it is what limits crews. */
assert.ok(companyAction(S, b, 'premises', '').ok, 'moved into the trade workshop');
assert.equal(siteBase(b).crews, 1, 'a trade workshop holds one crew');
assert.ok(siteBase(b).rent > 0, 'the base costs rent every month');

/* Gear: a crew needs tools and a machine, and it is paid from the company account. */
const beforeGear = accountBalance(b);
assert.ok(buySiteGear(S, b, 'tools', 'standard', false).ok);
assert.ok(buySiteGear(S, b, 'machine', 'standard', false).ok);
assert.ok(accountBalance(b) < beforeGear, 'gear came out of the company account, not personal cash');
assert.equal(gearCoverage(b).crews, 1, 'one crew is covered by gear');

/* Staff: engineers, workers and a supervisor on the company payroll. */
const beforeHire = accountBalance(b);
for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, role);
assert.equal(b.staff.length, 5);
assert.ok(accountBalance(b) < beforeHire, 'onboarding came out of the company account');
assert.equal(crewFormBlocker(S, b), null, 'a base, people and gear make a crew possible');
const crew = formCrew(S, b).crew;
assert.equal(crew.workerIds.length, 3);
assert.equal(crewFormBlocker(S, b).code, 'capacity', 'the workshop holds one crew and it is formed');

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
assert.match(second.msg, /no free crew/, 'the refusal says the company has no free crew');

/* Run the build: each month the instalment is banked in the company account and materials leave it. */
let guard = 0;
while (!project.done && guard < 40) { advancePropertyDevelopment(S); guard++; }
assert.ok(project.done, 'the company finishes the build');
assert.equal(S.propertyDev.units.length, project.unitsPlanned, 'the units hand over');
assert.ok(accountBalance(b) > 0, 'the company account kept its margin');
assert.ok(project.companyPaid > 0 && project.materialsPaid > 0, 'the project records what it received and what it spent');
assert.equal(crew.projectId, null, 'the crew comes off the site when the build is handed over');
assert.ok(S.propertyDev.units.every(u => u.projectId === project.id));

/* The company account is separate: taking money out returns it to the player's own cash. */
const beforeOut = S.money.cash;
const balance = accountBalance(b);
assert.ok(moveOutOfCompany(S, b, 1000000).ok);
assert.equal(S.money.cash, beforeOut + 1000000, 'money taken out reaches the player');
assert.equal(accountBalance(b), balance - 1000000);
assert.equal(moveOutOfCompany(S, b, balance * 10).ok, false, 'the company cannot pay out more than it holds');

/* Firing pays severance from the company account. */
const worker = b.staff.find(e => e.role === 'worker');
const beforeFire = accountBalance(b);
assert.ok(fireSiteStaff(S, b, worker.id).ok);
assert.ok(accountBalance(b) < beforeFire, 'severance came out of the company account');

/* A month the account cannot cover is arrears in words, not a personal bill. */
const pl = { net: -50e6, revenue: 0, costs: 50e6 };
const settled = settleCompanyAccountMonth(S, b, pl);
assert.equal(settled.balance, 0);
assert.ok(settled.arrears > 0, 'the shortfall is recorded');

/* A company with no office refuses a site and says so, and a company that is not a construction company refuses too. */
const officeLevel = b.enterprise.office;
b.enterprise.office = 0;
assert.equal(projectBlocker(S, b, plot2).code, 'base', 'a home office refuses a site and names the base');
b.enterprise.office = officeLevel;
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
assert.ok(setSupplier(S, b, 'bulk').ok);
assert.equal(supplierFor('bulk').priceIndex < 1, true);

console.log('Construction company: base with a crew limit, payroll from the company account, crews, gear, supplier-priced materials, company cash separate from personal cash, refusals that name the missing piece, and one company state on two tabs.');
