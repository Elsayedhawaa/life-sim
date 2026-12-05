/* v653 - EGYPT WAGE TAX 2013 TO 2016 (Law 11/2013, Law 96/2015; art. 13 exemption LE 7,000). Sources: docs/egypt-tax-schedule-sources.md.
   Single derived source for the top rows (marked there). Birth year 1970 for any built life. Year -> table: in force on 1 July. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeMonthlyNetPay, egyptLaw91TableFor, egyptLaw91TaxOnNet } from '../src/data/economy.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: got ${a}, expected ${b}`);

/* 2014, gross 3,000: insurance 330 = 3,960 a year; 36,000 - 3,960 = 32,040; less 7,000 = 25,040. 0 to 5,000 free; 20,040 at 10% = 2,004
   a year = 167.00 a month. Net 3,000 - 167 - 330 = 2,503. */
{ const p = computeMonthlyNetPay(3000, 'egy', 2014, true, null); near(p.incomeTax, 167, '2014 tax'); near(p.net, 2503, '2014 net'); }
/* 2014, gross 6,000: 72,000 - 7,920 = 64,080; less 7,000 = 57,080. 25,000 at 10% = 2,500; 15,000 at 15% = 2,250; 12,080 at 20% = 2,416.
   Annual 7,166 = 597.17 a month. Net 6,000 - 597.17 - 660 = 4,742.83. */
{ const p = computeMonthlyNetPay(6000, 'egy', 2014, true, null); near(p.incomeTax, 597.17, '2014 tax at 6,000'); near(p.net, 4742.83, '2014 net at 6,000'); }
/* 2016 (Law 96/2015: first LE 6,500 free), gross 3,000: base 25,040; 6,500 free; 18,540 at 10% = 1,854 = 154.50 a month. Net 3,000 - 154.50 - 330 = 2,515.50. */
{ const p = computeMonthlyNetPay(3000, 'egy', 2016, true, null); near(p.incomeTax, 154.5, '2016 tax'); near(p.net, 2515.5, '2016 net'); }
/* The 25% row (2013 table) and the 22.5% row (2015 table), annual net income 300,000.
   2013 table: 25,000 at 10% = 2,500 (5,000 to 30,000); 15,000 at 15% = 2,250; 205,000 at 20% = 41,000 (45,000 to 250,000);
   50,000 at 25% = 12,500. Total 58,250.
   2015 table: 23,500 at 10% = 2,350 (6,500 to 30,000); 2,250; 155,000 at 20% = 31,000 (45,000 to 200,000); 100,000 at 22.5% = 22,500.
   Total 58,100. */
near(egyptLaw91TaxOnNet(300000, egyptLaw91TableFor(2013)).tax, 58250, '2013 table at 300,000');
near(egyptLaw91TaxOnNet(300000, egyptLaw91TableFor(2016)).tax, 58100, '2015 table at 300,000');

for (const y of [2013, 2014, 2015]) assert.equal(egyptLaw91TableFor(y).bands[0][0], 5000, `${y} on the 2013 table`);
assert.equal(egyptLaw91TableFor(2016).bands[0][0], 6500, '2016 on the 2015 table');
assert.equal(egyptLaw91TableFor(2012).exemption, 4000, '2012 stays on the 2005 table');

/* MONOTONE, every year this patch moves: annual net 0 to 500,000 in LE 100 steps; monthly gross 0 to 40,000 in LE 10 steps through the engine. */
for (let y = 2013; y <= 2016; y++) {
  const t = egyptLaw91TableFor(y); let last = 0;
  for (let n = 0; n <= 500000; n += 100) { const tax = egyptLaw91TaxOnNet(n, t).tax; assert.ok(tax >= last, `${y}: tax fell at net ${n}`); last = tax; }
  let lastNet = 0, lastTax = 0;
  for (let g = 0; g <= 40000; g += 10) {
    const p = computeMonthlyNetPay(g, 'egy', y, true, null);
    assert.ok(p.incomeTax >= lastTax, `${y}: tax fell at gross ${g}`); assert.ok(p.net >= lastNet, `${y}: take-home fell at gross ${g}`);
    lastTax = p.incomeTax; lastNet = p.net;
  }
  /* no jump above the marginal rate of the band the next pound lands in */
  let prev = 0;
  t.bands.forEach(([top, rate]) => { if (top !== Infinity) { const d = egyptLaw91TaxOnNet(top + 10, t).tax - egyptLaw91TaxOnNet(top, t).tax; const next = t.bands[t.bands.findIndex(b => b[0] === top) + 1][1]; assert.ok(d <= 10 * next + 1e-9, `${y}: jump at ${top}`); } });
}
/* BUSINESS PROFIT TAX unchanged (v651), measured before this patch. */
{
/* v658 UPDATED PINS: these were the old generic wage-bracket path (the 'before' figures), which was never a company tax. Now hand oracle, corporate profits tax on annual profit = 12 x monthly: 2013 20% under 10m a year; 2016 22.5%: 72,000 x 22.5% / 12 = 1,350; 18,000 x 22.5% / 12 = 337.5 rounds to 338. */
/* v674i - THE PATH WAS REPLACED BY THE RULING, NOT BY A FAULT. The player's shop is a sole trade, so its profit takes the personal
   bands with the 20,000 a year personal exemption applied before the brackets, and no social insurance (Egypt's bands: PwC Egypt
   individual summary, read 5 December 2026; the 20,000 exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024). The corporate
   figures these rows used to pin are gone because he owns no company. For years before 2026 the bands and the exemption are the 2026
   figures multiplied by wageFactor, a game device, not the statute. The figures below are hand-derived from the bands and the scaled
   exemption, not read off the code; at 6,000 a month in 2026, 72,000 less the 20,000 exemption leaves 52,000, of which 40,000 is at 0%
   and 12,000 at 10%, so 1,200 a year and 100 a month. The assertions were not weakened: same years, same three profits, same equality. */
  const BEFORE = { 2013: [0, 105, 1086], 2016: [0, 53, 1002] };
  for (const y of Object.keys(BEFORE)) [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 })); S.year = Number(y); S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}`);
  });
}
console.log('v653 ok');
