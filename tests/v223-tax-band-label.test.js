import assert from 'node:assert/strict';
/* v223 - A BAND RATE PRINTS AS THE ENGINE CHARGED IT. The old test grepped views.js for a formatting literal, so it went red
   when v654 changed the print without the card ever printing a wrong rate. This asserts the render: Egypt 2019 (Law 97/2018,
   band 3 is 15% less a 45% discount = 8.25%) prints "8.25% on ..." and never "8.3%". */
const store = new Map();
globalThis.localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { renderPayslipHtml } = await import('../src/ui/views.js');
const { getCountry } = await import('../src/data/countries.js');
const { salaryNetFor } = await import('../src/systems/moneyTruth.js');
const plain = (html) => String(html).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

const S = ensureExtendedState(createNewLifeState({ seed: 7, country: 'egy', birthYear: 1980 }));
S.year = 2019; S.month = 6; S.career.employed = true;
S.career.job = { title: 'Accountant', employer: 'Test Co', monthlyGross: 7650, weeklyHours: 40, track: 'business' };
const slip = salaryNetFor(S);
const band = slip.taxBands.find(b => Math.abs(b.rate - 0.0825) < 1e-9);
assert.ok(band, `the fixture must charge a band at exactly 8.25% (rates: ${slip.taxBands.map(b => b.rate).join(', ')})`);
const text = plain(renderPayslipHtml(S, S.career.job, getCountry('egy'), true));
assert.ok(/8\.25% on [\d,]+ EGP a month/.test(text), 'the card prints the 8.25% band as 8.25%');
assert.ok(!text.includes('8.3%'), 'the card never rounds it up to 8.3%');
console.log('Passed v223 tax band label');
