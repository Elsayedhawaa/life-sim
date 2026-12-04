import assert from 'node:assert/strict';
/* v626 - THE CARD'S WORKING MUST PRODUCE THE CARD'S TAX, IN EVERY COUNTRY AND YEAR.
   The 1997 Egypt card printed "charged on 13,172 a month" and bands whose rates gave 3,406.65 against a tax row of
   3,854, because the note rebuilt the base as gross less social insurance less exemption (right for Egypt 2021+ and
   wrong for every earlier Egyptian year, where the engine charges the bands on the whole gross) and then stretched
   the last slice to make the printed slices add up. The note now reads slip.taxBase. This test asserts on the RENDERED
   card, not on the function: the printed slices add to the printed base, the printed rates produce the printed tax,
   and no printed slice sits more than a pound from the band the engine charged. Fixtures set birth years, never ages. */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPayslipHtml } = await import('../src/ui/views.js');
const { getCountry } = await import('../src/data/countries.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');

const num = (v) => Number(String(v).replace(/,/g, ''));
const plain = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

function card(country, year, gross) {
  const S = ensureExtendedState(createNewLifeState({ seed: 7, country, birthYear: 1980 }));
  S.year = year; S.month = 6; S.career.employed = true;
  S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: gross, weeklyHours: 40, track: 'business' };
  return { text: plain(renderPayslipHtml(S, S.career.job, getCountry(country), true)), slip: salaryNetFor(S) };
}

let checked = 0, taxFree = 0;
/* tur is left out on purpose: Turkiye's engine subtracts the tax on the minimum-wage base from the computed tax
   (Law 7349), so there the bands legitimately produce MORE than the tax row. The card does not print that credit yet,
   which is a separate fault of the same family, reported rather than papered over here. */
for (const country of ['egy', 'gbr', 'usa', 'deu', 'jpn', 'bra', 'ind', 'sau']) {
  for (const year of [1997, 2005, 2013, 2020, 2021, 2024]) {
    for (const gross of [3000, 7650, 14800, 60000]) {
      const { text, slip: pay } = card(country, year, gross);
      const label = `${country} ${year} gross ${gross}`;
      if (pay.taxFree || !(pay.incomeTax > 0)) { taxFree++; continue; }
      const m = text.match(/Income tax is charged on ([\d,]+) \S+ a month(.*?)Of that, (?:the first ([\d,]+) \S+ is tax-free; )?(.*?)([\d,]+) \S+ (?:Development duty .*?)?Social insurance/); /* v650: the Egypt 1994-2004 card has a Development duty row between the two; the tax read here is still the Income tax row */
      assert.ok(m, `${label}: the card names the base and the bands`);
      const [, base, middle, free, bandText, printedTax] = m;
      const bands = [...bandText.matchAll(/([\d.]+)% on ([\d,]+) \S+ a month/g)].map(x => ({ rate: Number(x[1]) / 100, amount: num(x[2]) }));
      assert.ok(bands.length >= 1, `${label}: the bands print`);
      /* 1. the base is the engine's own taxBase, never a figure rebuilt on the card */
      assert.ok(Math.abs(num(base) - Math.round(pay.taxBase)) <= 1, `${label}: base ${base} is the engine taxBase ${pay.taxBase}`);
      /* 2. the printed slices, free slice included, add to the printed base exactly */
      const slices = num(free || 0) + bands.reduce((n, b) => n + b.amount, 0);
      assert.equal(slices, num(base), `${label}: printed slices ${slices} add to the printed base ${base}`);
      /* 3. the printed rates produce the printed tax, to the pound */
      const implied = bands.reduce((n, b) => n + b.amount * b.rate, 0);
      assert.ok(Math.abs(implied - num(printedTax)) <= 1, `${label}: printed bands give ${implied.toFixed(2)} against the printed tax ${printedTax}`);
      /* 4. no printed slice is a stretched one: each is within a pound of the band the engine charged */
      const engine = pay.taxBands.filter(b => b.rate > 0 && b.taxMonthly > 0).map(b => b.taxableMonthly);
      assert.equal(bands.length, engine.length, `${label}: every charged band prints`);
      engine.forEach((v, i) => assert.ok(Math.abs(bands[i].amount - v) <= 1, `${label}: band ${i} prints ${bands[i].amount}, engine charged on ${v}`));
      /* 5. deductions are named only when the engine took them off */
      const claimsSocial = /gross less ([\d,]+) \S+ social insurance/.test(middle);
      assert.equal(claimsSocial, Number(pay.taxBase) < Number(pay.gross) - 0.5, `${label}: the deductions clause is printed only where the engine took them off (base ${pay.taxBase} vs gross ${pay.gross})`);
      if (claimsSocial) assert.ok(Math.abs(num(middle.match(/gross less ([\d,]+)/)[1]) - pay.socialSecurity) <= 1, `${label}: the social insurance named is the one taken`);
      checked++;
    }
  }
}
assert.ok(checked >= 120, `enough cards checked (${checked})`);
console.log(`payslip bands: ${checked} rendered cards reconcile, ${taxFree} tax-free months skipped`);
