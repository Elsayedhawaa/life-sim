/* v654 - EGYPT WAGE TAX 2017 TO 2019 (Law 82/2017, Law 97/2018, with the band discounts). Sources: docs/egypt-tax-schedule-sources.md.
   MODELLING CHOICE, said in the doc: the discount is taken BAND BY BAND. Second source for it: aliateck's effective rates,
   2017: 10/15/20% x (1 - .80/.40/.05) = 2/9/19%; 2018: x (1 - .85/.45/.075) = 1.5/8.25/18.5%. The regulation was not read.
   Birth year 1970 for the built life. Year -> table: in force on 1 July (2020 is not in this patch). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeMonthlyNetPay, egyptLaw91TableFor, egyptLaw91TaxOnNet } from '../src/data/economy.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
import { getCountry } from '../src/data/countries.js';
import { renderPayslipHtml } from '../src/ui/views.js';
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: got ${a}, expected ${b}`);

/* 1. THE EFFECTIVE RATES the second source prints. */
{
  const eff = (y) => egyptLaw91TaxOnNet(1e6, egyptLaw91TableFor(y)).bands.map(b => b.rate);
  assert.deepEqual(eff(2017), [0, 0.02, 0.09, 0.19, 0.225], '2017: 2% / 9% / 19%, then 22.5% with no discount');
  assert.deepEqual(eff(2018), [0, 0.015, 0.0825, 0.185, 0.225], '2018: 1.5% / 8.25% / 18.5%, then 22.5%');
}
/* 2. THE FOUR POINTS, 2018 table, annual net income, pinned to the band-by-band figures.
   30,000: 22,000 at 10% = 2,200, less 85% = 330.
   45,000: 330 + 15,000 at 15% = 2,250, less 45% = 1,237.50, total 1,567.50.
   60,000: 1,567.50 + 15,000 at 20% = 3,000, less 7.5% = 2,775, total 4,342.50.
   200,000: 4,342.50 + 140,000 at 20% = 28,000, less 7.5% = 25,900, total 30,242.50. */
{
  const t = egyptLaw91TableFor(2018);
  near(egyptLaw91TaxOnNet(30000, t).tax, 330, '30,000'); near(egyptLaw91TaxOnNet(45000, t).tax, 1567.5, '45,000');
  near(egyptLaw91TaxOnNet(60000, t).tax, 4342.5, '60,000'); near(egyptLaw91TaxOnNet(200000, t).tax, 30242.5, '200,000');
  /* above 200,000 the fifth bracket takes no discount: 250,000 = 30,242.50 + 50,000 at 22.5% = 11,250 */
  near(egyptLaw91TaxOnNet(250000, t).tax, 41492.5, '250,000');
}
/* 3. HAND-COMPUTED THROUGH THE ENGINE. 2018 gross 3,000: 36,000 - 3,960 = 32,040 - 7,000 = 25,040; 8,000 free; 17,040 at 1.5% = 255.60 a year
   = 21.30 a month; net 3,000 - 21.30 - 330 = 2,648.70. Gross 6,000: 72,000 - 7,920 = 64,080 - 7,000 = 57,080; 8,000 free; 22,000 at 1.5% = 330;
   15,000 at 8.25% = 1,237.50; 12,080 at 18.5% = 2,234.80; total 3,802.30 = 316.86 a month; net 6,000 - 316.86 - 660 = 5,023.14.
   2017 gross 6,000: 7,200 free; 22,800 at 2% = 456; 15,000 at 9% = 1,350; 12,080 at 19% = 2,295.20; 4,101.20 = 341.77; net 4,998.23. */
{
  let p = computeMonthlyNetPay(3000, 'egy', 2018, true, null); near(p.incomeTax, 21.3, '2018 tax at 3,000'); near(p.net, 2648.7, '2018 net at 3,000');
  p = computeMonthlyNetPay(6000, 'egy', 2018, true, null); near(p.incomeTax, 316.86, '2018 tax at 6,000'); near(p.net, 5023.14, '2018 net at 6,000');
  p = computeMonthlyNetPay(6000, 'egy', 2017, true, null); near(p.incomeTax, 341.77, '2017 tax at 6,000'); near(p.net, 4998.23, '2017 net at 6,000');
  assert.equal(computeMonthlyNetPay(6000, 'egy', 2019, true, null).net, computeMonthlyNetPay(6000, 'egy', 2018, true, null).net, '2019 takes the 2018 table');
}
/* 4. THE YEARS: 2017 on its table, 2018 and 2019 on the next; 2016 keeps v653's table; 2020 is not moved here. */
assert.equal(egyptLaw91TableFor(2017).bands[0][0], 7200); assert.equal(egyptLaw91TableFor(2019).bands[0][0], 8000);
assert.equal(egyptLaw91TableFor(2016).bands[0][0], 6500); assert.equal(egyptLaw91TableFor(2020), null, '2020 not in this patch');

/* 5. MONOTONE for every patched year: annual net 0 to 500,000 in LE 100 steps; monthly gross 0 to 40,000 in LE 10 steps through the engine. */
for (const y of [2017, 2018, 2019]) {
  const t = egyptLaw91TableFor(y); let last = 0;
  for (let n = 0; n <= 500000; n += 100) { const tax = egyptLaw91TaxOnNet(n, t).tax; assert.ok(tax >= last, `${y}: tax fell at net ${n}`); last = tax; }
  let lastNet = 0, lastTax = 0;
  for (let g = 0; g <= 40000; g += 10) {
    const p = computeMonthlyNetPay(g, 'egy', y, true, null);
    assert.ok(p.incomeTax >= lastTax, `${y}: tax fell at gross ${g}`); assert.ok(p.net >= lastNet, `${y}: take-home fell at gross ${g}`);
    lastTax = p.incomeTax; lastNet = p.net;
  }
  /* NO CLIFF: ten pounds more income at the edges 30,000 / 45,000 / 200,000 adds no more than ten pounds at the next band's effective rate */
  for (const edge of [30000, 45000, 200000]) {
    const i = t.bands.findIndex(b => b[0] === edge);
    const next = t.bands[i + 1][1] * (1 - ((t.discounts && t.discounts[i + 1]) || 0));
    const d = egyptLaw91TaxOnNet(edge + 10, t).tax - egyptLaw91TaxOnNet(edge, t).tax;
    assert.ok(d <= 10 * next + 1e-9, `${y}: jump of ${d} at ${edge}`);
  }
}
/* 6. THE RENDERED CARD: the printed slices add to the printed base, the printed rates are the effective rates, and gross - tax - insurance = net. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'egy', birthYear: 1970 }));
  S.year = 2018; S.month = 6; S.player.age = 2018 - 1970; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 6000, weeklyHours: 40, track: 'business' };
  const t = String(renderPayslipHtml(S, S.career.job, getCountry('egy'), true)).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const base = Number(t.match(/charged on ([\d,]+) EGP a month/)[1].replace(/,/g, ''));
  const free = Number(t.match(/the first ([\d,]+) EGP is tax-free/)[1].replace(/,/g, ''));
  const slices = [...t.matchAll(/([\d.]+)% on ([\d,]+) EGP a month/g)].map(m => ({ rate: Number(m[1]), amt: Number(m[2].replace(/,/g, '')) }));
  assert.deepEqual(slices.map(s => s.rate), [1.5, 8.25, 18.5], 'the card prints the effective rates');
  assert.equal(free + slices.reduce((n, s) => n + s.amt, 0), base, 'the printed slices add to the printed base');
  const gross = Number(t.match(/Gross paid ([\d,]+) EGP/)[1].replace(/,/g, ''));
  const tax = Number(t.match(/-([\d,]+) EGP Social insurance/)[1].replace(/,/g, ''));
  const ins = Number(t.match(/Social insurance .*? -([\d,]+) EGP Total deducted/)[1].replace(/,/g, ''));
  const net = Number(t.match(/Net take-home .*? ([\d,]+) EGP Why this pay/)[1].replace(/,/g, ''));
  assert.equal(gross - tax - ins, net, `gross ${gross} - tax ${tax} - insurance ${ins} = net ${net}`);
}
/* 7. BUSINESS PROFIT TAX unchanged (v651), measured before this patch. */
{
/* v658 UPDATED PINS: these were the old generic wage-bracket path (the 'before' figures), which was never a company tax. Now hand oracle, corporate profits tax on annual profit = 12 x monthly: 22.5% flat, as 2016. */
/* v674i - THE PATH WAS REPLACED BY THE RULING, NOT BY A FAULT. The player's shop is a sole trade, so its profit takes the personal
   bands with the 20,000 a year personal exemption applied before the brackets, and no social insurance (Egypt's bands: PwC Egypt
   individual summary, read 5 December 2026; the 20,000 exemption: Law 7 of 2024, Deloitte Middle East, 4 April 2024). The corporate
   figures these rows used to pin are gone because he owns no company. For years before 2026 the bands and the exemption are the 2026
   figures multiplied by wageFactor, a game device, not the statute. The figures below are hand-derived from the bands and the scaled
   exemption, not read off the code; at 6,000 a month in 2026, 72,000 less the 20,000 exemption leaves 52,000, of which 40,000 is at 0%
   and 12,000 at 10%, so 1,200 a year and 100 a month. The assertions were not weakened: same years, same three profits, same equality. */
  const BEFORE = { 2017: [0, 44, 983], 2018: [0, 17, 912] };
  for (const y of Object.keys(BEFORE)) [400, 1500, 6000].forEach((p, i) => {
    const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1970 })); S.year = Number(y); S.month = 6;
    assert.equal(computeBusinessTax(S, p).tax, BEFORE[y][i], `profit ${p} in ${y}`);
  });
}
console.log('v654 ok');
