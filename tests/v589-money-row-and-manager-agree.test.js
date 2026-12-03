/* v589 — ONE TRUTH FOR A BUSINESS'S MONEY, AND THE MANAGER TILE IS THE LINE UNDER IT.
   Hawaa Tech's money tab printed "The shop's money: -343,247 EGP in cash" beside a card saying the reserve holds 0 and the
   bills go unpaid: the row was capitalInvested + retainedEarnings, a bookkeeping figure the month never pays. A startup's
   money is its reserve and its unpaid bills are arrears; a construction company's money is its account. The funding offer
   also asked for three months at last month's loss while the same card said 12,112 of bills were unpaid, so funding it left
   the bills where they were. And the Team header printed MANAGER 375 while the payroll block under it printed Manager 0. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';

function tech() {
  const S = createNewLifeState({ country: 'egy', seed: 589 });
  ensureExtendedState(S);
  S.year = 1997; S.month = 5; S.player.age = 26; S.money.cash = 1e6;
  createBusiness(S, 'tech_founder', 'Hawaa Tech', {});
  const biz = S.career.businesses.find(b => b.typeId === 'tech_founder');
  biz.tech.reserve = 0;
  biz.tech.arrears = 12112;
  biz.fundingStage = 1;
  /* a manager sits on the roster at 375 and the settled month charged 0 for him: the two figures that used to disagree */
  biz.staff = [{ id: 'st_1', name: 'Shaimaa Nassar', role: 'manager', wageLocal: 375, skill: 60, hoursPerWeek: 40 }];
  biz.lastPL = { year: S.year, month: S.month, revenue: 1407, costs: 13519, profit: -12112, net: -12112, tax: 0, wages: 0, staffWages: 0, benefits: 0, manager: 0, rent: 0, other: 13519, fundingUsed: 0, items: [] };
  biz.history = [biz.lastPL];
  return { S, biz };
}

const { S, biz } = tech();
const html = renderBusinessWorkspace(S, biz, 'money');
assert.match(html, /The money it has/, 'a startup money row is named for the money it has');
assert.ok(!/The shop's money/.test(html), 'a software company does not call its money the shop\'s');
assert.match(html, /its funding reserve, and 12,112 EGP of bills it could not pay/, 'the row names the reserve and the unpaid bills');
assert.match(html, /Fund it: 48,448 EGP \(the 12,112 EGP of unpaid bills, then three months at last month's loss\)/,
  'the offer clears the unpaid bills as well as three months of losses');
/* the money row is never a negative cash figure: the month pays losses from the reserve and leaves the rest as unpaid bills */
const rowLine = html.split('\n').find(l => /The money it has/.test(l)) || '';
assert.ok(!/\u2212/.test(rowLine), 'the money row prints no negative figure: ' + rowLine.slice(0, 200));

/* the manager tile is the figure the payroll block prints */
const team = renderBusinessWorkspace(S, biz, 'team');
const tileBlock = team.slice(team.indexOf('bd-tiles'), team.indexOf('On the payroll'));
const tileMgr = /Manager<\/[^>]*><[^>]*>([^<]+)</.exec(tileBlock);
const payBlock = team.slice(team.indexOf('On the payroll'), team.indexOf('Hire'));
const payMgr = /Manager<\/[^>]*><[^>]*>([^<]+)</.exec(payBlock);
assert.ok(tileMgr && payMgr, 'the manager tile and the manager payroll row both print');
assert.equal(tileMgr[1].trim(), payMgr[1].trim(), `the manager tile and the payroll row print one figure: ${tileMgr[1]} vs ${payMgr[1]}`);

console.log('v589: the money row is the money the business has, the offer clears the bills, and the manager figure is one number.');
