import assert from 'node:assert/strict';
/* v712 - THE PAYSLIP'S TAX BANDS ADD TO ITS GROSS, LINE BY LINE.
   The tax is charged on a taxable base, not on the gross: social insurance is
   not taxed and the personal exemption is not income. The payslip used to print
   the bands alone, so a reader adding them to the gross found a gap with no
   line to account for it (a 7,650 gross whose bands covered 5,559). The note
   now names the base and both deductions, and the last slice carries the
   rounding, so the printed slices add to the printed base and the base adds to
   the printed gross. Fixtures set birth years, never ages. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPayslipHtml } = await import('../src/ui/views.js');
const { getCountry } = await import('../src/data/countries.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');
const { computeMonthlyNetPay: computeMonthlyNetPayFor } = await import('../src/data/economy.js');

const num = (v) => Number(String(v).replace(/,/g, ''));
const plain = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

function payslip(year, gross) {
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1990 }));
  S.year = year; S.month = 6;
  S.career.employed = true;
  S.career.job = { title: 'Junior Petroleum Specialist', monthlyGross: gross, weeklyHours: 40, track: 'corporate' };
  return { S, text: plain(renderPayslipHtml(S, S.career.job, getCountry('egy'), true)), slip: salaryNetFor(S) };
}

/* Read the note and add it up the way a player would. */
function check(year, gross) {
  const { text, slip } = payslip(year, gross);
  const m = text.match(/Income tax is charged on ([\d,]+) EGP a month: ([\d,]+) EGP gross less ([\d,]+) EGP social insurance less ([\d,]+) EGP exempt\. Of that, the first ([\d,]+) EGP is tax-free; (.+?) EGP Social insurance/);
  assert.ok(m, `${year}: the note names the base and its two deductions`);
  const [, base, printedGross, social, exempt, free, bandText] = m;
  const bands = [...bandText.matchAll(/([\d.]+)% on ([\d,]+) EGP a month/g)].map(x => ({ rate: Number(x[1]) / 100, amount: num(x[2]) }));
  assert.ok(bands.length >= 1, `${year}: the bands print`);
  /* The tax row prints its label, then the note, then the amount, so the
     amount is the figure sitting immediately before the social-insurance row. */
  const printedTax = num((text.match(/-([\d,]+) EGP Social insurance/) || [])[1]);
  /* 1. The printed bands, free slice included, add to the printed base. */
  const slices = num(free) + bands.reduce((n, b) => n + b.amount, 0);
  assert.equal(slices, num(base), `${year}: the bands add to the base they are charged on (${slices} vs ${base})`);
  /* 2. The base plus both deductions is the printed gross, to the pound: each figure is rounded for the card, so a
     pound of rounding between them is display, not a missing line. */
  assert.ok(Math.abs(num(base) + num(social) + num(exempt) - num(printedGross)) <= 1, `${year}: base plus social insurance plus exemption is the gross (${num(base)}+${num(social)}+${num(exempt)} vs ${printedGross})`);
  /* 2b. And the base is the engine's own taxBase, not a figure rebuilt from the gross. */
  assert.ok(Math.abs(num(base) - Math.round(slip.taxBase)) <= 1, `${year}: the printed base is the engine's taxBase (${base} vs ${Math.round(slip.taxBase)})`);
  /* 3. The gross the note names is the gross the payslip paid. */
  assert.equal(num(printedGross), slip.gross, `${year}: the note names the gross actually paid`);
  assert.equal(num(social), slip.socialSecurity, `${year}: and the social insurance actually taken`);
  /* 4. The tax charged is the tax those bands produce, to the unit. */
  const bandTax = bands.reduce((n, b) => n + b.amount * b.rate, 0);
  assert.ok(Math.abs(bandTax - printedTax) <= 1, `${year}: the bands produce the tax charged (${bandTax.toFixed(2)} vs ${printedTax})`);
}

check(2023, 7650);
check(2021, 7650);
check(2024, 7650);
check(2023, 22000);
/* A country on the generic path charges the bands on the whole gross, so its
   card names the gross as the base and claims no deduction it did not take. */
{
  const S = ensureExtendedState(createNewLifeState({ seed: 9, country: 'gbr', birthYear: 1985 }));
  S.year = 2023; S.month = 6; S.career.employed = true;
  S.career.job = { title: 'Analyst', monthlyGross: 3200, weeklyHours: 40, track: 'corporate' };
  const text = plain(renderPayslipHtml(S, S.career.job, getCountry('gbr'), true));
  const m = text.match(/Income tax is charged on ([\d,]+) GBP a month\. Of that, (?:the first ([\d,]+) GBP is tax-free; )?(.+?) GBP Social insurance/);
  assert.ok(m, 'a UK payslip names its base too');
  const [, base, free, bandText] = m;
  const bands = [...bandText.matchAll(/([\d.]+)% on ([\d,]+) GBP a month/g)].map(x => num(x[2]));
  const ukPay = salaryNetFor(S);
  assert.ok(Math.abs(num(base) - Math.round(ukPay.taxBase)) <= 1, `the UK base is the engine's taxBase (${base} vs ${ukPay.taxBase})`);
  assert.equal(num(free || 0) + bands.reduce((n, v) => n + v, 0), num(base), 'the UK bands add to the base');
  assert.ok(!/gross less/.test(text), 'and it claims no deduction the engine did not make');
}
console.log('payslip tax base OK');
