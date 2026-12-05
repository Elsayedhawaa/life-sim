/* v486 - THE RESTATEMENT REACHES A SHOP THAT IS ALREADY OPEN, ON THE AGED READING (this reverses the v671 ruling). v671 kept
   the old return for every shop that predates it, so on his save the units a month charges as spoilage went straight back on
   the shelf and stayed there: his Edinburgh shop's shelf was frozen at 870 units while it was charged 79 a month for stock
   that was gone. A shelf that sat unsold for eight months does not still hold 870 good units, so the migration ages the shelf
   at the shop's own spoilage rate for the months it went unsold and writes off what that leaves as gone. One journal line with
   the months, the units and the amount; the flag makes it one-shot; from the next month the settlement keeps the gone stock
   off the shelf. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import * as be from '../src/systems/businessEngine.js';
import { shelfValueLocal } from '../src/systems/businessCatalog.js';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { listCommercialPremises } from '../src/systems/businessPremises.js';

function state() {
  const S = createNewLifeState({ country: 'egy', seed: 31 }); ensureExtendedState(S);
  S.year = 2026; S.month = 3; S.money.cash = 5e7; S.player.age = 30;
  return S;
}
/* a shop with stock on the shelf and a settled month that expired part of it */
function shop(S, { unsold = 3, units = 100, pick = 0 } = {}) {
  const u = listCommercialPremises(S, S.city, 'egy', 'egy', { typeId: 'cafe', city: S.city, country: 'egy' }, 'Nasr City')
    .filter(x => x.family === 'shop' && x.sizeKey === 'small')[pick];
  const b = be.createBusiness(S, 'cafe', 'Corner', { mode: 'full_time', unitId: u.unitId, district: 'Nasr City' }).biz;
  const line = (b.shelfCost && Object.keys(b.shelfCost)[0]) || 'espresso';
  b.shelf = { [line]: units };
  b.shelfCost = { [line]: 0.5 };
  b.shelfValueLocal = shelfValueLocal(S, b);
  /* the months it went unsold, newest first: a settled month that took nothing at all */
  b.history = Array.from({ length: unsold }, (_, i) => ({ year: 2026, month: i + 1, pl: { revenue: 0 } }));
  b.lastPL = { items: [], revenue: 0 };
  delete b.shelfV671;
  return { b, line };
}
const unitsOf = b => Object.values(b.shelf || {}).reduce((a, x) => a + (Number(x) || 0), 0);

test('v486: an unsold shelf is aged at the shop\'s own rate, and the line says the months, the units and the amount', () => {
  const S = state();
  const { b, line } = shop(S, { unsold: 3, units: 100 });
  const before = { units: unitsOf(b), value: b.shelfValueLocal };
  const n = be.migrateShelfRestatementV486(S);
  assert.equal(n, 1, 'one shop restated');
  assert.equal(b.shelfV671, true, 'and it now carries the flag a new launch carries');
  /* 15% a month for three months: what survives is 100 x 0.85^3 = 61 */
  assert.equal(b.shelf[line], 61, 'the shelf keeps only what three months at its own spoilage rate would leave');
  assert.equal(unitsOf(b), 61);
  assert.equal(b.shelfValueLocal, shelfValueLocal(S, b), 'the shelf value is the one stored figure, written by the same function the month reads');
  assert.ok(b.shelfValueLocal < before.value, 'and it fell');
  assert.equal(b.shelfRestatedV486.units, before.units - 61);
  assert.equal(b.shelfRestatedV486.months, 3);
  const said = (S.journal || []).filter(j => /written off/.test(j.text || ''));
  assert.equal(said.length, 1, 'one line');
  assert.match(said[0].text, /39 units/);
  assert.match(said[0].text, /sat unsold for 3 months/);
  assert.match(said[0].text, /Corner/);
  assert.match(said[0].text, /only what can still be sold/);
});

test('v486: a shop that sold something in its last month has not gone unsold and is only flagged', () => {
  const S = state();
  const { b } = shop(S, { unsold: 0, units: 100 });
  const shelf = JSON.stringify(b.shelf);
  assert.equal(be.migrateShelfRestatementV486(S), 0);
  assert.equal(b.shelfV671, true);
  assert.equal(JSON.stringify(b.shelf), shelf, 'its shelf is untouched');
});

test('v486: it runs once; a second pass changes nothing and says nothing', () => {
  const S = state();
  const { b } = shop(S);
  be.migrateShelfRestatementV486(S);
  const shelf = JSON.stringify(b.shelf), value = b.shelfValueLocal, lines = (S.journal || []).length;
  assert.equal(be.migrateShelfRestatementV486(S), 0);
  assert.equal(JSON.stringify(b.shelf), shelf);
  assert.equal(b.shelfValueLocal, value);
  assert.equal((S.journal || []).length, lines, 'no second journal line');
});

test('v486: a shop that already carries the flag is left alone', () => {
  const S = state();
  const { b } = shop(S);
  b.shelfV671 = true;
  const shelf = JSON.stringify(b.shelf);
  assert.equal(be.migrateShelfRestatementV486(S), 0);
  assert.equal(JSON.stringify(b.shelf), shelf);
});

test('v486: a shelf unsold for years is emptied and never goes negative', () => {
  const S = state();
  const { b } = shop(S, { unsold: 40, units: 100 });
  be.migrateShelfRestatementV486(S);
  assert.equal(unitsOf(b), 0);
  assert.equal(b.shelfValueLocal, 0);
  assert.equal(Object.values(b.shelf).every(x => (Number(x) || 0) >= 0), true);
});

test('v486: a dead shop and a shop that has never settled are only flagged', () => {
  const S = state();
  const { b } = shop(S);
  b.lastPL = null; b.history = [];
  assert.equal(be.migrateShelfRestatementV486(S), 0);
  assert.equal(b.shelfV671, true, 'flagged, so the restated rule holds from now on');
  const dead = JSON.parse(JSON.stringify(b));
  dead.id = 'biz_dead'; dead.dead = true; delete dead.shelfV671;
  S.career.businesses.push(dead);
  assert.equal(be.migrateShelfRestatementV486(S), 0);
  assert.equal(dead.shelfV671, undefined, 'a dead shop is not touched');
});

test('v486: the month after charges no spoilage for the stock that is gone', () => {
  const S = state();
  const { b } = shop(S, { unsold: 8, units: 1000 });
  const twin = JSON.parse(JSON.stringify(b));
  /* nobody in it and no money to order with, so the month is pure shelf: his Edinburgh shop's case */
  for (const x of [b, twin]) {
    x.country = 'gbr'; x.figuresCurrency = 'gbr';
    x.staff = []; x.manager = null; x.ownerManaged = true; x.retainedCash = 0; x.stockOrderMonthKey = 0;
  }
  S.money.cash = 0;
  be.migrateShelfRestatementV486(S);
  const restated = be.computeBusinessMonth(S, b);
  const old = be.computeBusinessMonth(S, twin);
  assert.ok(restated.spoilage < old.spoilage, `spoilage ${restated.spoilage} should be under ${old.spoilage}: the 400 units are not on the shelf to spoil again`);
  assert.ok(unitsOf(b) < unitsOf(twin), 'and the shelf holds less, because the 400 never came back');
  assert.ok(unitsOf(b) <= Math.floor(1000 * Math.pow(0.85, 8)), 'the shelf is the aged shelf less this month\'s own spoilage, and never regains the gone units');
  assert.equal(restated.revenue, 0, 'nothing is served with nobody in the shop');
});
