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
assert.match(html, /Fund it: 48,448 EGP \(12,112 EGP of unpaid bills, then three months at 12,112 EGP a month\)/,
  'the offer clears the unpaid bills as well as three months of losses');
/* the money row is never a negative cash figure: the month pays losses from the reserve and leaves the rest as unpaid bills */
const rowLine = html.split('\n').find(l => /The money it has/.test(l)) || '';
assert.ok(!/\u2212/.test(rowLine), 'the money row prints no negative figure: ' + rowLine.slice(0, 200));

/* the manager tile is the figure the payroll block prints */
const team = renderBusinessWorkspace(S, biz, 'team');
const tileBlock = team.slice(team.indexOf('bd-tiles'), team.indexOf('On the payroll'));
/* v639 - the tile's label and its figure are separated by whatever the row builder emits (a newline, a class attribute,
   the tabular face). Match the pair with whitespace allowed, not the exact adjacency of one build. */
const tileMgr = /Manager<\/[^>]*>\s*<[^>]*>([^<]+)</.exec(tileBlock);
const payBlock = team.slice(team.indexOf('On the payroll'), team.indexOf('Hire'));
/* v639 - the payroll's manager row now carries its note inside the label span (a <small> naming what the month charged
   against what he is on now), so the label no longer ends at "Manager". Read the row's value whatever the label holds. */
const payMgr = /Manager(?:<small>[\s\S]*?<\/small>)?<\/span>\s*<span[^>]*>([^<]+)</.exec(payBlock);
assert.ok(tileMgr && payMgr, 'the manager tile and the manager payroll row both print');
/* v639 - TWO FACTS, NAMED AS TWO. The tile prints what the manager is on (375, the roster wage); the payroll row prints what
   the settled month CHARGED (0), and when they differ the row carries a note naming both. What this test guards is that the
   difference is never silent: equal when nothing settled, and when they differ the row says which is which. */
assert.equal(tileMgr[1].trim(), '375 EGP', 'the tile prints the roster wage');
assert.equal(payMgr[1].trim(), '0 EGP', 'the payroll row prints what the settled month charged');
assert.match(payBlock, /what the month charged, not his wage: he is on 375 EGP now/, 'and the row says which figure it is, and what he is on');
{ /* with no settled month the two figures are the same number and no note is printed */
  const { S: S2, biz: b2 } = tech();
  delete b2.lastPL; b2.history = [];
  const t2 = renderBusinessWorkspace(S2, b2, 'team');
  const tile2 = /Manager<\/[^>]*>\s*<[^>]*>([^<]+)</.exec(t2.slice(t2.indexOf('bd-tiles'), t2.indexOf('On the payroll')));
  const pay2 = /Manager(?:<small>[\s\S]*?<\/small>)?<\/span>\s*<span[^>]*>([^<]+)</.exec(t2.slice(t2.indexOf('On the payroll'), t2.indexOf('Hire')));
  assert.ok(tile2 && pay2, 'both print with no settled month');
  assert.equal(tile2[1].trim(), pay2[1].trim(), `with nothing settled the tile and the row are one figure: ${tile2[1]} vs ${pay2[1]}`);
}

console.log('v589: the money row is the money the business has, the offer clears the bills, and the manager figure is one number.');
