/* v585 — A MONTH'S CLOSING BALANCE IS THE BALANCE IN THE ACCOUNT.
   A construction company that is building on its own plot pays that instalment out of the same account its trading
   settles into, and the build is paid after the trading has settled. The statement used to record the balance from
   before that draw: his May statement closed at 275,960 EGP while the account held 67,541, and the 208,419 between
   them was the build. The month now names the build on its own line and closes on the account, so what it opened
   with, what it kept, what the build took and what it closed with all add up, and the closing figure is the Cash row. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { companyAction } from '../src/systems/companyLifecycle.js';
import { buyPlot, startProject, advancePropertyDevelopment } from '../src/systems/propertyDev.js';
import {
  ensureConstruction, moveIntoCompany, hireSiteStaff, formCrew, buySiteGear,
  tickCompanyMonth, finalizeCompanyMonth, companyStatement, accountBalance, ensureConstruction as ec
} from '../src/systems/companyConstruction.js';
import { renderSiteTabHtml } from '../src/ui/companyConstructionView.js';

const S = createNewLifeState({ country: 'egy', seed: 585 });
ensureExtendedState(S);
S.year = 2026; S.month = 4; S.player.age = 30; S.money.cash = 1e9;

const b = createBusiness(S, 'enterprise_construction', 'Hawaa Construction', { mode: 'full_time' }).biz;
companyAction(S, b, 'niche', '0');
b.enterprise.stage = 'trading';
ec(S, b);

/* the trade workshop the company is founded with comes with a starter roster; this test is about the statement, so the
   roster is cleared and filled with the five people a crew actually needs */
b.staff = [];
assert.ok(moveIntoCompany(S, b, 30e6).ok, 'the player put money into the company');
assert.ok(companyAction(S, b, 'premises', '').ok, 'the company rented a base');
{const _r=buySiteGear(S, b, 'tools', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'tools', 'standard', false) refused: "+_r.msg);}
{const _r=buySiteGear(S, b, 'machine', 'standard', false);assert.ok(_r.ok,"buySiteGear(S, b, 'machine', 'standard', false) refused: "+_r.msg);}
for (const role of ['architect', 'technician', 'worker', 'worker', 'worker']) assert.ok(hireSiteStaff(S, b, role).ok, role);
const crew = formCrew(S, b).crew;

/* the company owns the plot, so the company pays the instalments out of its own account */
const plot = buyPlot(S, { country: 'egy', era: 2026, city: 'alexandria', sizeSqm: 600, floors: 5, payer: b }).plot;
assert.ok(plot, 'the company bought a plot from its own account');
const start = startProject(S, plot.id, { unitTypeId: 'apartment', builder: { companyId: b.id } });
assert.ok(start.ok, start.msg);
const project = S.propertyDev.projects[0];
assert.equal(project.companyPaid !== undefined, true);
const ownerPays = project.ownerPays;
assert.equal(ownerPays, true, 'the company owns the plot, so the company pays the instalment');

/* one month: the trading settles, then the build takes its instalment, then the month closes */
const openingAccount = accountBalance(b);
const pl = { revenue: 0, costs: 17970, wages: 9885, rent: 6580, other: 1505, tax: 0, net: -17970 };
tickCompanyMonth(S, b, pl);
const afterTrading = accountBalance(b);
assert.equal(afterTrading, openingAccount - 17970, 'the trading settled into the account');
advancePropertyDevelopment(S);
const accountAfterBuild = accountBalance(b);
const draw = afterTrading - accountAfterBuild;
assert.ok(draw > 0, 'the build took its instalment out of the account');
/* the defect: before the month is closed, the statement still carries the balance from before the draw */
const hBefore = ensureConstruction(S, b).treasury.history[0];
assert.equal(hBefore.balance, afterTrading, 'the settlement wrote the balance before the build paid');
assert.notEqual(hBefore.balance, accountAfterBuild, 'that figure is not the account');

finalizeCompanyMonth(S, b);
const h = ensureConstruction(S, b).treasury.history[0];
const st = companyStatement(S, b);
assert.equal(h.build, draw, 'the build is named on its own line, at the amount the account actually paid');
assert.equal(h.closesAt, accountAfterBuild, 'the month closes on the balance in the account');
assert.equal(h.balance, accountAfterBuild, 'the history entry balance is the account');
assert.equal(st.closesAt, accountBalance(b), 'the statement and the Cash row are one figure');
assert.equal(st.opening + st.kept - st.build, st.closesAt, 'what it opened with, kept, and paid to the build add up to what it closed with');
assert.equal(st.opening, openingAccount, 'the opening figure is the account the month started with');
assert.match(st.line, /went to your own build/, 'the statement says where the money went');
assert.match(st.line, /The account closed at/, 'the statement says what it closed at');

const html = renderSiteTabHtml(S, b);
assert.match(html, /To your own build/, 'the company card prints the build as a named line');
assert.match(html, /The account closed at/, 'the company card prints the closing balance');
assert.match(html, /Opened the month at/, 'the company card prints what the month opened with');

/* a company with no build of its own is unchanged: no build line, and the closing figure is still the account */
const S2 = createNewLifeState({ country: 'egy', seed: 586 });
ensureExtendedState(S2);
S2.year = 2026; S2.month = 4; S2.player.age = 30; S2.money.cash = 1e9;
const b2 = createBusiness(S2, 'enterprise_construction', 'Hawaa Contracting', { mode: 'full_time' }).biz;
companyAction(S2, b2, 'niche', '0');
b2.enterprise.stage = 'trading';
ensureConstruction(S2, b2);
b2.staff = [];
{const _r=moveIntoCompany(S2, b2, 5e6);assert.ok(_r.ok,"moveIntoCompany(S2, b2, 5e6) refused: "+_r.msg);}
{const _r=companyAction(S2, b2, 'premises', '');assert.ok(_r.ok,"companyAction(S2, b2, 'premises', '') refused: "+_r.msg);}
tickCompanyMonth(S2, b2, pl);
finalizeCompanyMonth(S2, b2);
const st2 = companyStatement(S2, b2);
assert.equal(st2.build, 0, 'no own build, no build line');
assert.equal(st2.closesAt, accountBalance(b2), 'a company with no build still closes on its account');
assert.equal(st2.opening + st2.kept - st2.build, st2.closesAt, 'and its parts still add up');

console.log('v585: the month closes on the account, and the own build is a named line.');
