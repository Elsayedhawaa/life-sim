/* v650 - EGYPT WAGE TAX 1994 TO 2004 (Law 187/1993). Sources and open gaps: docs/egypt-tax-schedule-sources.md.
   Fixtures set the birth year, never the age: birth year 1970 for every life here (27 in 1997, 33 in 2003). */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import { computeMonthlyNetPay, egyptWageTaxAnnual1994, egyptFamilyRelief1994, egyptHouseholdFor } from '../src/data/economy.js';
import { getCountry } from '../src/data/countries.js';
import { renderPayslipHtml } from '../src/ui/views.js';

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.005, `${msg}: got ${a}, expected ${b}`);
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/* 1. THE PUBLISHED WORKED EXAMPLE (Kitamura and Abdellatif, A115, section 3.1.2), later family relief (2003 set).
   Taxable income after insurance and the exempt allowances 10,920; 10% = 1,092 and 2,000 off = 7,828;
   family allowance 2,000 (unmarried) = base 5,828; 20% = 1,165.60 a year = 97.13 a month. */
{
  const a = egyptWageTaxAnnual1994(10920, 2003, { married: false, children: 0 });
  near(a.costRelief, 3092, 'the 10% plus 2,000 relief (1,092 + 2,000)');
  near(a.family, 2000, 'family relief, unmarried, 2003 set');
  near(a.annualBase, 5828, 'the tax base');
  near(a.bandTax, 1165.6, 'the annual tax');
  near(a.bandTax / 12, 97.13, 'the monthly tax, to the cent');
  assert.equal(a.duty, 0, 'no development duty: the base is under 18,000');
}

/* 2. A HAND-COMPUTED 1997 CASE, 1997 family set. Egypt 1997, gross 1,500 a month, married with a child.
     Insurance 11%: 165 a month, 1,980 a year.   Pay after insurance: 18,000 - 1,980 = 16,020.
     10% = 1,602, plus 2,000 = 3,602.             Family relief 1997, married with children: 1,920.
     Base: 16,020 - 3,602 - 1,920 = 10,498.        20% of 10,498 = 2,099.60 a year = 174.97 a month. Base is under 18,000: no duty.
     Net: 1,500 - 174.97 - 165 = 1,160.03. */
{
  const r = computeMonthlyNetPay(1500, 'egy', 1997, true, { married: true, children: 1 });
  near(r.socialSecurity, 165, '1997 insurance'); near(r.incomeTax, 174.97, '1997 tax, married with a child');
  near(r.net, 1160.03, '1997 net'); assert.equal(r.developmentDuty, 0);
  /* and the same pay with no household passed is single: relief 1,440, base 10,978, tax 2,195.60 a year = 182.97 a month */
  const s = computeMonthlyNetPay(1500, 'egy', 1997, true);
  near(s.incomeTax, 182.97, '1997 tax, single'); near(s.net, 1152.03, '1997 net, single');
}

/* 3. THE DUTY. Egypt 1997, gross 6,000 single.
     Insurance 660 a month, 7,920 a year.  After: 72,000 - 7,920 = 64,080.  10% = 6,408 + 2,000 = 8,408.  Family 1,440.
     Base: 64,080 - 8,408 - 1,440 = 54,232.  Bands: 20% of 50,000 = 10,000; 32% of 4,232 = 1,354.24; sum 11,354.24 a year = 946.19 a month.
     Duty: 2% of (54,232 - 18,000) = 724.64 a year = 60.39 a month.  Income tax = 946.19 + 60.39 = 1,006.58. */
{
  const r = computeMonthlyNetPay(6000, 'egy', 1997, true, { married: false, children: 0 });
  near(r.developmentDuty, 60.39, 'duty'); near(r.incomeTax, 1006.58, 'tax including duty');
  /* each band slice is rounded to the cent on its own (833.33 + 112.85 = 946.18), the tax is rounded once (946.19) */
  assert.ok(Math.abs(r.taxBands.reduce((n, b) => n + b.taxMonthly, 0) - 946.19) <= 0.011, 'the bands without the duty');
  near(r.net, 4333.42, 'net');
}

/* 4. FAMILY RELIEF BY YEAR: the 1997 set through 2002, the Kitamura set from 2003 (the switch year is a modelling choice, not law). */
assert.deepEqual([1997, 2002].map(y => [egyptFamilyRelief1994(y, {}), egyptFamilyRelief1994(y, { married: true }), egyptFamilyRelief1994(y, { married: true, children: 2 })]), [[1440, 1680, 1920], [1440, 1680, 1920]]);
assert.deepEqual([2003, 2004].map(y => [egyptFamilyRelief1994(y, {}), egyptFamilyRelief1994(y, { married: true }), egyptFamilyRelief1994(y, { married: true, children: 2 })]), [[2000, 2500, 3000], [2000, 2500, 3000]]);

/* 5. THE EDGES STAY ON THE OLD PATH: 1993 and 2005 carry no duty line and no family relief. */
for (const y of [1993, 2005]) { const r = computeMonthlyNetPay(6000, 'egy', y, true, { married: false, children: 0 }); assert.equal(r.developmentDuty, undefined, `${y} untouched`); assert.equal(r.familyRelief, undefined); }
for (const y of [1994, 2004]) assert.ok(computeMonthlyNetPay(6000, 'egy', y, true).developmentDuty > 0, `${y} on the new schedule`);

/* 6. THE SAVE SAYS WHO IS MARRIED: no spouse is single; a living spouse and a child under 18 move the relief. */
const life = (year, withFamily) => {
  const S = ensureExtendedState(createNewLifeState({ seed: 11, country: 'egy', birthYear: 1970 }));
  S.year = year; S.month = 6; S.player.age = year - 1970; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 6000, weeklyHours: 40, track: 'business' };
  if (withFamily) {
    const sp = createPerson(S, { role: 'spouse', age: 28 }); S.people[sp.id] = sp; S.relations.spouseIds = [sp.id];
    const ch = createPerson(S, { role: 'child', age: 3 }); S.people[ch.id] = ch; S.relations.childIds = [ch.id];
  }
  return S;
};
assert.deepEqual(egyptHouseholdFor(life(1997, false)), { married: false, children: 0, nosi: true });
assert.deepEqual(egyptHouseholdFor(life(1997, true)), { married: true, children: 1, nosi: true });

/* 7. THE RENDERED PAYSLIP: duty on its own line, the lines add up to the net, and the save's household drives the figure. */
const slipText = (S) => plain(renderPayslipHtml(S, S.career.job, getCountry('egy'), true));
const num = (t, re, what) => { const m = t.match(re); assert.ok(m, `the card prints ${what}`); return Number(m[1].replace(/,/g, '')); };
const single = slipText(life(1997, false)), family = slipText(life(1997, true));
const parts = (t) => ({
  gross: num(t, /Gross paid ([\d,]+) EGP/, 'gross'),
  tax: num(t, /-([\d,]+(?:\.\d+)?) EGP Development duty/, 'income tax'),
  duty: num(t, /Development duty .*? -([\d,]+(?:\.\d+)?) EGP Social insurance/, 'development duty'),
  ins: num(t, /Social insurance .*? -([\d,]+(?:\.\d+)?) EGP Total deducted/, 'social insurance'),
  net: num(t, /Net take-home .*? ([\d,]+) EGP Why this pay/, 'net'),
});
for (const [t, who] of [[single, 'single'], [family, 'married with a child']]) {
  assert.ok(/Development duty/.test(t), `${who}: the duty has its own line`);
  const p = parts(t);
  assert.ok(p.duty > 0 && p.tax > 0, `${who}: tax and duty both print`);
  assert.equal(p.gross - p.tax - p.duty - p.ins, p.net, `${who}: gross ${p.gross} - tax ${p.tax} - duty ${p.duty} - insurance ${p.ins} = net ${p.net}`);
}
assert.ok(parts(single).tax > parts(family).tax, 'a spouse and child lower the tax on the rendered card');
/* hand figures on the card: single 1997 gross 6,000 prints tax 947 + duty 60 = the 1,007 income tax the payslip settles (1,006.58 whole pounds), and net 4,333 */
assert.deepEqual([parts(single).tax, parts(single).duty, parts(single).net], [947, 60, 4333]);
console.log('ok v650 egypt wage tax 1994');
