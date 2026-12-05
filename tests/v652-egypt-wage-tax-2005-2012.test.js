/* v652 - EGYPT WAGE TAX 2005 TO 2012 (Law 91/2005 art. 8 and art. 13). Sources and gaps: docs/egypt-tax-schedule-sources.md.
   Fixtures set the birth year, never the age: birth year 1970 wherever a life is built. Which table a year takes is the one in
   force on 1 July (a modelling choice). Social insurance is the game's flat 11% (named gap in the doc). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeMonthlyNetPay, egyptLaw91TableFor, egyptLaw91TaxOnNet } from '../src/data/economy.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: got ${a}, expected ${b}`);

/* 1. HAND-COMPUTED, 2008. Gross 1,000: insurance 110 a month = 1,320 a year; pay after it 12,000 - 1,320 = 10,680; less the
   LE 4,000 personal exemption = 6,680 (already a multiple of 10). Bands: 0 to 5,000 free, 1,680 at 10% = 168 a year = 14.00 a month.
   Net 1,000 - 14 - 110 = 876. */
{
  const p = computeMonthlyNetPay(1000, 'egy', 2008, true, null);
  near(p.socialSecurity, 110, '2008 insurance'); near(p.incomeTax, 14, '2008 tax'); near(p.net, 876, '2008 net');
  near(p.taxBase, 556.67, '2008 base a month (6,680 / 12)');
}
/* Gross 3,000: insurance 330 a month = 3,960; after it 32,040; less 4,000 = 28,040. 15,000 at 10% = 1,500; 8,040 at 15% = 1,206.
   Annual 2,706 = 225.50 a month. Net 3,000 - 225.50 - 330 = 2,444.50. */
{
  const p = computeMonthlyNetPay(3000, 'egy', 2008, true, null);
  near(p.incomeTax, 225.5, '2008 tax at 3,000'); near(p.net, 2444.5, '2008 net at 3,000');
}
/* Gross 6,000: insurance 660 a month = 7,920; after it 64,080; less 4,000 = 60,080. 15,000 at 10% = 1,500; 20,000 at 15% = 3,000;
   20,080 at 20% = 4,016. Annual 8,516 = 709.67 a month. Net 6,000 - 709.67 - 660 = 4,630.33. */
{
  const p = computeMonthlyNetPay(6000, 'egy', 2008, true, null);
  near(p.incomeTax, 709.67, '2008 tax at 6,000'); near(p.net, 4630.33, '2008 net at 6,000');
  assert.deepEqual(p.taxBands.map(b => b.rate), [0, 0.1, 0.15, 0.2], 'the card names every band the engine charged');
}
/* Rounded DOWN to LE 10: gross 1,000 is already whole; gross 1,001 gives 12,012 - 1,321.32 - 4,000 = 6,690.68, charged on 6,680. */
{
  const t = egyptLaw91TableFor(2008);
  near(egyptLaw91TaxOnNet(6690, t).tax, 169, 'a net of 6,690 pays 169'); // 1,690 at 10%
  const p = computeMonthlyNetPay(1001, 'egy', 2008, true, null);
  near(p.taxBase, 557.5, 'the base is the net income rounded down to LE 10 (6,690 / 12)');
}

/* 2. THE YEARS. 2005 to 2012 take the 2005 table; 2004 keeps the Law 187/1993 path and 2013 is not this patch's.
   The 7 Dec 2012 variant (Law 101/2012) was in force from 7 Dec 2012 to 19 May 2013: it holds no 1 July, so no year uses it. */
for (let y = 2005; y <= 2012; y++) assert.equal(egyptLaw91TableFor(y).exemption, 4000, `${y} takes the 2005 table`);
assert.equal(egyptLaw91TableFor(2004), null, '2004 stays on the 1994 to 2004 wage schedule');

/* 3. MONOTONE: tax never falls as pay rises, walked in LE 100 steps of annual net income from 0 to 500,000, and in LE 10 steps of
   monthly gross from 0 to 40,000 through the real engine, for every year this patch moves. */
for (let y = 2005; y <= 2012; y++) {
  const t = egyptLaw91TableFor(y); let last = 0;
  for (let n = 0; n <= 500000; n += 100) { const tax = egyptLaw91TaxOnNet(n, t).tax; assert.ok(tax >= last, `${y}: tax fell at net ${n}`); last = tax; }
  let lastNet = 0, lastTax = 0;
  for (let g = 0; g <= 40000; g += 10) {
    const p = computeMonthlyNetPay(g, 'egy', y, true, null);
    assert.ok(p.incomeTax >= lastTax, `${y}: tax fell at gross ${g}`);
    assert.ok(p.net >= lastNet, `${y}: take-home fell at gross ${g}`);
    lastTax = p.incomeTax; lastNet = p.net;
  }
}
/* No jump larger than the marginal rate on the next pound: across the band edges 5,000 / 20,000 / 40,000 a pound more income
   adds at most the top rate of the band it lands in. */
{
  const t = egyptLaw91TableFor(2008);
  for (const [edge, rate] of [[5000, 0.10], [20000, 0.15], [40000, 0.20]]) {
    const d = egyptLaw91TaxOnNet(edge + 10, t).tax - egyptLaw91TaxOnNet(edge, t).tax;
    assert.ok(d <= 10 * rate + 1e-9, `no jump at ${edge}: ${d}`);
  }
}

/* 4. BUSINESS PROFIT TAX IS OUTSIDE THE WAGE SCHEDULE (v651): unchanged by this patch. Measured on the head before it. */
{
/* v658 UPDATED PINS: these were the old generic wage-bracket path (the 'before' figures), which was never a company tax. Now hand oracle, corporate profits tax on annual profit = 12 x monthly: 20% flat; 6,000 a month = 72,000 x 20% / 12 = 1,200. */
/* v674i - THE PATH WAS REPLACED BY THE RULING, NOT BY A FAULT. The player's shop is a sole trade, so its profit takes the personal
   bands with the 20,000 a year personal exemption applied before the brackets, and no social insurance (Egypt's bands: PwC Egypt
   individual summary, read 5 December 2026; the 20,000 exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024). The corporate
   figures these rows used to pin are gone because he owns no company. For years before 2026 the bands and the exemption are the 2026
   figures multiplied by wageFactor, a game device, not the statute. The figures below are hand-derived from the bands and the scaled
   exemption, not read off the code; at 6,000 a month in 2026, 72,000 less the 20,000 exemption leaves 52,000, of which 40,000 is at 0%
   and 12,000 at 10%, so 1,200 a year and 100 a month. The assertions were not weakened: same years, same three profits, same equality. */
  const BEFORE = { 2005: [3, 216, 1315], 2008: [0, 187, 1261], 2012: [0, 116, 1110] };
  for (const y of Object.keys(BEFORE)) [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 }));
    S.year = Number(y); S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}`);
  });
}
/* 5. A foreign worker pays no Egyptian insurance and the same bands: the base is the whole pay less the exemption. */
{
  const p = computeMonthlyNetPay(1000, 'egy', 2008, false, null);
  near(p.socialSecurity, 0, 'no insurance'); near(p.taxBase, 666.67, 'base (12,000 - 4,000) / 12 = 8,000 / 12');
}
console.log('v652 ok');
