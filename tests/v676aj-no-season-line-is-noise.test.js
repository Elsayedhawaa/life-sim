// v676aj - NO LINE NOBODY CAN ACT ON.
// The household breakdown printed "Summer utilities -7 EGP" and "Outside the season +22 EGP": the season normalisation's own rounding,
// dressed as causes. A cause now prints only when it is at least a part in a hundred of the household's flat month, and the balancing
// line prints only beside a cause, because a month explained by nothing should not carry a line that explains nothing. A real cause
// (a Ramadan table, a summer month's bills, a September school start) still prints. The money is untouched: the twelve shaped months
// still total twelve flat months, and a month's own figure is still the flat basket plus its movement.
import assert from 'node:assert/strict';
import { openSave, closeScene } from './fixtures/v676o-his-save.mjs';
import { advanceSingleTurn } from '../src/core/gameLoop.js';
import { computeMonthlyStatement, renderMonthlyStatementHtml } from '../src/ui/documents.js';
import { householdSeason } from '../src/data/seasonCalendar.js';
import { livingBasketParts } from '../src/systems/economyEngine.js';

const S = openSave();
const stmts = [];
for (let i = 0; i < 4; i++) {
  advanceSingleTurn(S);
  closeScene(S);
  const st = computeMonthlyStatement(S);
  if (st && !st.nothingSettled) stmts.push(st);
}

/* 1. THE STORED MONTH PRINTS BY THE SAME RULE. 5/1998 was settled before this change and stored "Outside the season -7 EGP" on a
   753 EGP household; its summary is not rewritten, and the line is not printed. */
const stored = stmts.find(st => Number(st.month) === 5 && Number(st.year) === 1998);
if (stored) {
  const html = renderMonthlyStatementHtml(S, stored);
  assert.ok(!/Outside the season/.test(html), 'the stored 5/1998 statement prints no balancing line on a month with no cause');
  assert.ok(/Your household/.test(html), 'and still prints the household row');
}

/* 2. A BREAKDOWN THAT DOES PRINT ADDS UP TO THE ROW ABOVE IT, and every row on it is worth reading. */
for (const st of stmts) {
  const { hh, baseHousehold, shape } = st.household || {};
  if (!Array.isArray(shape) || !shape.length) continue;
  assert.equal(baseHousehold + shape.reduce((n, l) => n + l.amount, 0), hh,
    `${st.month}/${st.year}: the printed causes and the basket row add up to the household row`);
  const floor = Math.max(1, Math.round(Math.abs(hh) * 0.01));
  for (const l of shape) assert.ok(Math.abs(l.amount) >= floor, `${st.month}/${st.year}: "${l.label} ${l.amount}" is worth printing`);
  assert.ok(shape.some(l => l.label !== 'Outside the season'), `${st.month}/${st.year}: a balancing line never prints alone`);
}

/* 3. NO LINE NOBODY CAN ACT ON: a cause prints only at a part in a hundred of the flat month, and a month explained by nothing
   carries no balancing line either. */
const parts = livingBasketParts(S);
const flatMonth = Math.round(parts.food + parts.utilities + parts.transport + parts.phone);
assert.ok(flatMonth > 0, 'the household pays a basket: ' + flatMonth);
const year = Number(S.year) || 1998;
let bareMonths = 0;
for (let m = 1; m <= 12; m++) {
  const r = householdSeason({ ...S, year, month: m }, parts);
  const floor = Math.max(1, Math.round(r.flat * 0.01));
  for (const l of r.lines) {
    assert.ok(Math.abs(l.amount) >= floor, `${m}/${year}: "${l.label} ${l.amount} EGP" is at least a part in a hundred of the ${r.flat} EGP basket`);
    assert.ok(Math.abs(l.amount) >= 1, `${m}/${year}: no line is a fraction of a pound`);
  }
  const causes = r.lines.filter(l => l.id !== 'season');
  if (!causes.length) {
    bareMonths += 1;
    assert.ok(!r.lines.some(l => l.id === 'season'), `${m}/${year}: a month with no cause carries no balancing line: ${JSON.stringify(r.lines)}`);
  }
  /* 5. the month's own figure is the flat basket plus the movement, whatever the breakdown prints */
  assert.equal(r.month, r.flat + r.delta, `${m}/${year}: the month is the basket plus its movement`);
}
assert.ok(bareMonths >= 1, 'the year measured has a month with no cause in it, so this rule is exercised: ' + bareMonths);
assert.deepEqual(householdSeason({ ...S, year: 1998, month: 8 }, parts).lines, [],
  'the month that printed "Summer utilities -7 EGP" and "Outside the season +22 EGP" prints neither');

/* 4. A REAL CAUSE STILL PRINTS. A Ramadan month names the table, a summer month with real bills names them, September names school. */
const household = { ...S, player: { ...S.player, religion: 'muslim' }, year: 1998 };
const big = { food: 3000, utilities: 800, transport: 400, phone: 150, schoolAgeChildren: 1 };
const jan = householdSeason({ ...household, month: 1 }, big);
const ramadan = jan.lines.find(l => l.id === 'ramadan');
assert.ok(ramadan && ramadan.amount > 0, 'January 1998 is a Ramadan month and names the table: ' + JSON.stringify(jan.lines));
const jul = householdSeason({ ...household, month: 7 }, big);
const summer = jul.lines.find(l => l.id === 'utilities');
assert.ok(summer && summer.amount > 0, 'July names the summer bills it charges: ' + JSON.stringify(jul.lines));
const sep = householdSeason({ ...household, month: 9 }, big);
const school = sep.lines.find(l => l.id === 'school');
assert.ok(school && school.amount > 0, 'September names the school start for one child: ' + JSON.stringify(sep.lines));

/* 5. THE MONEY IS UNTOUCHED: twelve shaped months still total twelve flat months, to the pound. */
let twelve = 0;
for (let m = 1; m <= 12; m++) twelve += householdSeason({ ...S, year, month: m }, parts).month;
assert.equal(twelve, flatMonth * 12, `the year still totals twelve flat baskets: ${twelve} vs ${flatMonth * 12}`);

console.log('v676aj no season line is noise: ok');
