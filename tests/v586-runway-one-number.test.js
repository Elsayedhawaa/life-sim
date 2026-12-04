/* v586 — ONE RUNWAY FOR ONE COMPANY.
   The Site desk divided the account by last month's wages and bills while the portfolio row divided the same account by
   the average loss of the generic business history: one company read 25 months on one screen and 17 on the other. Both
   now read the company's own runway, and its burn names the bills and the instalment the company's own build will ask
   for, taken from the same helper the payment uses so the two cannot drift. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { buyPlot, startProject, advancePropertyDevelopment, nextBuildInstalment } from '../src/systems/propertyDev.js';
import {
  ensureConstruction, moveIntoCompany, hireSiteStaff, formCrew, buySiteGear,
  tickCompanyMonth, finalizeCompanyMonth, companyRunway, accountBalance
} from '../src/systems/companyConstruction.js';
import { businessRunway, businessRunwayText } from '../src/systems/businessGrowth.js';

const S = createNewLifeState({ country: 'egy', seed: 586 });
ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e9;

const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
companyAction(S, b, 'niche', '0');
b.enterprise.stage = 'trading';
ensureConstruction(S, b);
b.staff = []; /* the unit's roster is not what this test is about: it is about the runway */
{const _r=moveIntoCompany(S, b, 30e6);assert.ok(_r.ok,"moveIntoCompany(S, b, 30e6) refused: "+_r.msg);}
{const _r=companyAction(S, b, 'premises', '');assert.ok(_r.ok,"companyAction(S, b, 'premises', '') refused: "+_r.msg);}
{const _r=buySiteGear(S, b, 'tools', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'tools', 'standard', false) refused: "+_r.msg);}
{const _r=buySiteGear(S, b, 'machine', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'machine', 'standard', false) refused: "+_r.msg);}
for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, role);
assert.ok(formCrew(S, b).crew);

/* a company with no build of its own: the burn is the bills alone */
const pl = { revenue: 0, costs: 17970, wages: 9885, rent: 6580, other: 1505, tax: 0, net: -17970 };
tickCompanyMonth(S, b, pl);
finalizeCompanyMonth(S, b);
const plain = companyRunway(S, b);
assert.equal(plain.build, 0, 'no own build, nothing from the build in the burn');
assert.equal(plain.burn, plain.bills, 'the burn is the bills');
assert.equal(Math.floor(plain.months), businessRunway(S, b).months, 'the portfolio row and the desk read one figure');

/* now the company's own build starts asking the account for money */
const plot = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5, payer: b }).plot;
assert.ok(plot, 'the company bought a plot from its own account');
const start = startProject(S, plot.id, { unitTypeId: 'apartment', builder: { companyId: b.id } });
assert.ok(start.ok, start.msg);
const project = S.propertyDev.projects[0];
const instalment = nextBuildInstalment(S, project);
assert.ok(instalment.need > 0, 'the build will ask the account for its instalment');

const rw = companyRunway(S, b);
assert.equal(rw.build, instalment.need, 'the runway divides by the same instalment the payment will take');
assert.equal(rw.burn, rw.bills + rw.build, 'the burn is the bills and the build together');
/* v624 - ONE RUNWAY, ONE NUMBER: the months are the account over the last settled month's loss, here and on the home
   block. The bills-and-build coverage stays, named as bills (billMonths), for the top-up ladder's own question. */
assert.equal(rw.months, accountBalance(b) / Math.abs(rw.lastNet), 'the months are the account over the last settled month, not over the burn');
assert.equal(rw.billMonths, accountBalance(b) / rw.burn, 'the bills-and-build coverage is kept, named as bills, for the top-up ladder');
assert.match(rw.line, /last settled month/, 'the line says what the runway is');
assert.match(rw.line, /asks the account for .* next month/, 'the line names the build instalment on its own line');
assert.match(rw.line, /not a loss/, 'and says the instalment is not a loss');

/* v624 - WHAT THIS PINS CHANGED. Until 0f9d2a62 the row, the desk and the sentence all read companyRunway's burn, which
   counts the next instalment of the company's own build as a loss. That is money into its own asset, and the company's own
   line says the build waits rather than the company closing, so the burn was never a loss. The loss line is now the last
   settled month like every other business, the countdown divides the account by it, and the build instalment is named on
   its own line (buildLine / .build) instead of being folded into the loss. */
const port = businessRunway(S, b);
assert.equal(port.equity, rw.cash, 'the row and the desk read the same money');
assert.ok(port.lastNet < 0, 'the company settled a losing month');
assert.equal(port.lossPerMonth, Math.abs(port.lastNet), 'the loss line is the last settled month, not the build instalment');
assert.equal(port.months, Math.max(0, Math.floor(port.equity / Math.abs(port.lastNet))), 'the countdown divides that money by that loss');
assert.match(businessRunwayText(S, b).build, /asks the account for .* next month/, 'the build instalment is named on its own line');
assert.match(businessRunwayText(S, b).build, /not a loss/, 'and says it is not a loss');
assert.ok(!/instalment/.test(businessRunwayText(S, b).long), 'the loss sentence does not count the build');

/* the payment and the runway are one number: the instalment the helper quotes is what leaves the account */
const before = accountBalance(b);
advancePropertyDevelopment(S);
assert.equal(before - accountBalance(b), instalment.need, 'the account paid exactly the instalment the runway divided by');

console.log('v586: one runway, one burn, and the build instalment named in it.');

/* v587 — the twelve-month card says why a year has nothing in it */
const { renderSiteTabHtml } = await import('../src/ui/companyConstructionView.js');
const html = renderSiteTabHtml(S, b);
assert.match(html, /No tender is in the book, so the year counts no contract money in\./, 'the card says why the year counts nothing in');
assert.match(html, /Your own build has \d+ months? left; its crew frees when it finishes and can bid then\./, 'and when the crew frees');
console.log('v587: the outlook says why the year has nothing in it.');
