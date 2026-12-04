/* v590 — A HIRED MANAGER IS ON THE PAYROLL, WHATEVER SHAPE HE IS STORED IN.
   Hawaa Tech keeps Amina Mansour in biz.manager, not as a staff row. The settled month charged his 375, but the payroll
   block printed "Manager 0 EGP" and the tile above it printed the roster total without him, so the screen said the company
   paid nothing for the man who runs it. The tile, the payroll line and the settled charge are now one figure. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { createBusiness } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';

function build(lastPL) {
  const S = createNewLifeState({ country: 'egy', seed: 590 });
  ensureExtendedState(S);
  S.year = 1997; S.month = 5; S.player.age = 26; S.money.cash = 1e6;
  createBusiness(S, 'tech_founder', 'Hawaa Tech', {});
  const biz = S.career.businesses.find(b => b.typeId === 'tech_founder');
  biz.staff = [
    { id: 'st_1', name: 'Basma Salem', role: 'developer', wageLocal: 570, skill: 82, hoursPerWeek: 40 },
    { id: 'st_2', name: 'Aliaa El-Gendy', role: 'designer', wageLocal: 570, skill: 95, hoursPerWeek: 40 },
  ];
  biz.manager = { name: 'Amina Mansour', skill: 39, wage: 375, personId: 'mgr_1495', hiredYear: 1996, hiredMonth: 5 };
  if (lastPL) { biz.lastPL = lastPL; biz.history = [lastPL]; }
  return { S, biz };
}
const grab = (html, from, to, label) => {
  const block = html.slice(html.indexOf(from), to ? html.indexOf(to) : undefined);
  const m = new RegExp(label + '</[^>]*><[^>]*>([^<]+)<').exec(block);
  return m ? m[1].trim() : null;
};

/* a month settled before the item record still charges the manager, and the screen prints his wage */
{
  const { S, biz } = build({ year: 1997, month: 4, revenue: 1176, costs: 13519, profit: -12343, net: -12343, tax: 0, wages: 4066, manager: 375, rent: 0, other: 9453, fundingUsed: 0 });
  const team = renderBusinessWorkspace(S, biz, 'team');
  const tileMgr = grab(team, 'bd-tiles', 'On the payroll', 'Manager');
  const payMgr = grab(team, 'On the payroll', 'Hire', 'Manager');
  assert.equal(tileMgr, payMgr, `the tile and the payroll line are one figure: ${tileMgr} vs ${payMgr}`);
  assert.match(tileMgr, /375/, 'the manager is paid his contracted 375, not 0');
  assert.match(team, /Amina Mansour/, 'the manager is named on the screen');
  assert.match(team, /375 EGP a month/, 'the manager row says what he is paid');
}
/* with no month settled the payroll is the roster plus the manager, and the tile is their sum */
{
  const { S, biz } = build(null);
  const team = renderBusinessWorkspace(S, biz, 'team');
  const tileMgr = grab(team, 'bd-tiles', 'On the payroll', 'Manager');
  assert.match(tileMgr, /375/, 'before a month settles the manager still costs 375');
  /* v602 — THE PAYROLL FIGURE IS THE TOTAL ROW, NOT A TILE. The tiles row drops the payroll tile the moment anybody is
     hired (it is a three-tile row then) and the same figure prints as the total row of the payroll block, next to its
     own parts. This test scraped a tile that a staffed business never renders, so the scrape came back null and the
     Number() threw. The figure is read where the page prints it, and the tile row is asserted to carry no second copy. */
  assert.equal(grab(team, 'bd-tiles', 'On the payroll', 'Payroll a month'), null, 'the payroll figure prints once, not also as a tile');
  const payTotal = grab(team, 'On the payroll', 'Hire', 'Payroll a month');
  assert.ok(payTotal, 'the payroll block prints its total');
  const rows = ['Wages to the roster', 'Benefits on the wages', 'Manager'].map(l => {
    const m = new RegExp(l + '</span><span[^>]*>([^<]+)<').exec(team); return m ? Number(m[1].replace(/[^0-9]/g, '')) : null;
  });
  const sum = rows.reduce((n, v) => n + v, 0);
  assert.equal(Number(payTotal.replace(/[^0-9]/g, '')), sum, `the payroll total is the sum of its printed rows: ${payTotal} vs ${rows.join('+')}`);
}
console.log('v590: the manager is on the payroll, at the wage the month charges.');
