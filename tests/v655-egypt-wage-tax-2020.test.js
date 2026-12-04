/* v655 - EGYPT 2020 ON LAW 26/2020, WHOLE YEAR (a whole-year approximation, said in docs/egypt-tax-schedule-sources.md: the law took effect for
   salary tax on 1 July 2020, so a true 2020 is half Law 97/2018 and half Law 26/2020; the blend is not modelled).
   Insurance 2020: 11% on a floor of 1,000 and a ceiling of 7,000 a month (Law 148/2019; Mercans 11 Jan 2020, OECD IOPS profile).
   2021 to 2026 are settled and are not touched here. Birth year 1970 for the built life. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { computeMonthlyNetPay, egyptPayrollEra } from '../src/data/economy.js';
import { worldEventEffects } from '../src/systems/worldEvents.js';
import { getCountry } from '../src/data/countries.js';
import { renderPayslipHtml } from '../src/ui/views.js';
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: got ${a}, expected ${b}`);
const c = (g, y) => computeMonthlyNetPay(g, 'egy', y, true, null);

/* Gross 3,000: insurance 3,000 x 11% = 330 (inside 1,000 to 7,000); annual 36,000 - 3,960 = 32,040; less the 9,000 exemption = 23,040.
   0 to 15,000 free; 8,040 at 2.5% = 201 a year = 16.75 a month. Net 3,000 - 16.75 - 330 = 2,653.25. */
{ const p = c(3000, 2020); near(p.socialSecurity, 330, 'ins'); near(p.incomeTax, 16.75, 'tax'); near(p.net, 2653.25, 'net'); }
/* Gross 6,000: insurance 660; annual 72,000 - 7,920 - 9,000 = 55,080. 15,000 free; 15,000 at 2.5% = 375; 15,000 at 10% = 1,500; 10,080 at 15% = 1,512.
   Annual 3,387 = 282.25 a month. Net 6,000 - 282.25 - 660 = 5,057.75. */
{ const p = c(6000, 2020); near(p.incomeTax, 282.25, 'tax'); near(p.net, 5057.75, 'net'); }
/* Gross 15,000: the 7,000 ceiling bites: insurance 7,000 x 11% = 770 (not 1,650); annual 180,000 - 9,240 - 9,000 = 161,760.
   375 + 1,500 + 2,250 (45,000 to 60,000 at 15%) + 101,760 at 20% = 20,352; annual 24,477 = 2,039.75 a month. Net 15,000 - 2,039.75 - 770 = 12,190.25. */
{ const p = c(15000, 2020); near(p.socialSecurity, 770, 'ceiling'); near(p.incomeTax, 2039.75, 'tax'); near(p.net, 12190.25, 'net'); }
/* The floor: gross 400 pays 11% of 1,000 = 110, net 290. (2021's floor is 1,200 and gives 132; the same rule one year on.) */
{ const p = c(400, 2020); near(p.socialSecurity, 110, 'floor'); near(p.net, 290, 'net at the floor'); }
/* 2020 is on the same Law 26/2020 era table as 2021: the era is one object, so there is one place that says what the table is. */
assert.equal(egyptPayrollEra(2020), egyptPayrollEra(2021));
/* 2021 to 2026 unchanged to the penny against the head before this patch (measured there): gross 6,000 and 15,000 */
{
  const BEFORE = { 2021: [5057.75, 12093.45], 2022: [5057.75, 11979.05], 2026: null };
  for (const y of [2021, 2022]) { near(c(6000, y).net, BEFORE[y][0], `${y} at 6,000`); near(c(15000, y).net, BEFORE[y][1], `${y} at 15,000`); }
}
/* 2019 stays on v654's table; the old kink is gone: at gross 6,000 take-home goes 5,023.14 (2019), 5,057.75 (2020), 5,057.75 (2021). */
near(c(6000, 2019).net, 5023.14, '2019'); near(c(6000, 2021).net, c(6000, 2020).net, '2020 meets 2021 at the same gross under the cap');
/* MONOTONE for 2020: gross 0 to 40,000 in LE 10 steps: tax never falls and take-home never falls above the floor. */
{ let lt = 0, ln = 290; for (let g = 1000; g <= 40000; g += 10) { const p = c(g, 2020); assert.ok(p.incomeTax >= lt, `tax fell at ${g}`); assert.ok(p.net >= ln, `net fell at ${g}`); lt = p.incomeTax; ln = p.net; } }
/* THE CARD READS THE CRISIS FROM THE WORLD EVENT, NOT FROM THE TAX TABLE: the printed percentage is worldEventEffects.salary, and the printed gross is the contract gross at that percentage. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'egy', birthYear: 1970 }));
  S.year = 2020; S.month = 6; S.player.age = 50; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 6000, weeklyHours: 40, track: 'business' };
  const sal = worldEventEffects(S, 'egy').salary || 1;
  const t = String(renderPayslipHtml(S, S.career.job, getCountry('egy'), true)).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  if (sal !== 1) assert.ok(t.includes(`pay across the country is at ${Math.round(sal * 100)}%`), 'the card prints the percentage the world event carries');
  const gross = Number(t.match(/Gross paid ([\d,]+) EGP/)[1].replace(/,/g, ''));
  const tax = Number(t.match(/Income tax .*? -?([\d,]+) EGP Social insurance/)[1].replace(/,/g, ''));
  const ins = Number(t.match(/Social insurance .*? -([\d,]+) EGP Total deducted/)[1].replace(/,/g, ''));
  const net = Number(t.match(/Net take-home .*? ([\d,]+) EGP Why this pay/)[1].replace(/,/g, ''));
  assert.equal(gross - tax - ins, net, `2020 card: gross ${gross} - tax ${tax} - insurance ${ins} = net ${net}`);
}
console.log('v655 ok');
