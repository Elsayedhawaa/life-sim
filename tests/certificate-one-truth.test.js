import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { V1_CERTIFICATES } from '../src/data/megaFinanceAndMarkets.js';
import { eraDepositRates } from '../src/data/economy.js';
import { bankEffectiveCdRate, buyBankCertificate } from '../src/systems/economyEngine.js';

/* CERTIFICATES, ONE TRUTH. The named catalogue (V1_CERTIFICATES, 60 rows,
   18 countries) is invented (che/swe/tur modelled policy-rate fill), has
   no era, and disagrees with what a locked certificate pays - so it is
   shown nowhere and booked nowhere. The one rate is bankEffectiveCdRate:
   era formula x bank factor + world shift. The card prints it, Lock books
   it exactly (before this slice the card printed the unrounded formula
   and the booking stored it rounded to 4dp - 175 of 540 cases agreed
   exactly), and the coupon/maturity read it off the booked record.
   No booked figure moves: Egypt and every other country book what they
   booked before, to the digit. */

const countries = Object.keys(V1_CERTIFICATES);
assert.equal(countries.length, 18, 'existing 18 countries, no more');

/* Whole class: every country, era and term the booking accepts. */
let cases = 0;
for (const country of countries) {
  for (const year of [1960, 1980, 2000, 2010, 2020, 2026]) {
    for (const term of [1, 2, 3, 5, 10]) {
      const S = createNewLifeState({ country, seed: 4 });
      ensureExtendedState(S);
      S.year = year; S.player.age = 35; S.money.cash = 1e9;
      const shown = bankEffectiveCdRate(S, term);
      const r = buyBankCertificate(S, 100000, term);
      assert.ok(r.ok, `${country} ${year} ${term}yr books: ${r.msg}`);
      const cd = S.money.certificates[0];
      assert.equal(cd.annualRate, shown, `${country} ${year} ${term}yr shown rate is the booked rate, exactly`);
      assert.equal(cd.rateBasis, 'modelled-era-formula', `${country} record carries its modelled basis`);
      assert.equal(cd.termYears, term, `${country} record carries its term`);
      assert.equal(cd.maturityYear, year + term, `${country} maturity reads the booked term`);
      assert.equal(cd.principal, 100000, `${country} principal is the amount locked`);
      cases++;
    }
  }
}
assert.equal(cases, 540, '540 country/era/term cases');

/* No figure moves. Booked rates pinned as they stood before the slice,
   Egypt first: era 1yr 13.9% in 2026, and the seed-4 player's bank books
   16.66% - not the catalogue's 21.5-30%. Turkiye still caps at 11%, not
   the catalogue's 40-40.5%. */
assert.equal(eraDepositRates('egy', 2026).cd1Yr, 0.139, 'Egypt era rate unchanged');
assert.equal(eraDepositRates('tur', 2026).cd1Yr, 0.11, 'Turkiye era cap unchanged');
{
  const S = createNewLifeState({ country: 'egy', seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 35; S.money.cash = 1e9;
  assert.equal(bankEffectiveCdRate(S, 1), 0.1666, 'Egypt shown rate is the old booked rate');
  buyBankCertificate(S, 100000, 1);
  assert.equal(S.money.certificates[0].annualRate, 0.1666, 'Egypt booked rate unchanged to the digit');
}

/* The catalogue prices nothing: no screen and no booking reads it. */
for (const f of ['src/ui/views.js', 'src/systems/economyEngine.js']) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.ok(!/V1_CERTIFICATES\s*\[/.test(src) && !/^\s*V1_CERTIFICATES,/m.test(src),
    `${f} never reads the catalogue (comments may name it)`);
  assert.ok(!src.includes('earlyPenalty'), `${f} never charges the catalogue penalty column`);
}
/* Coupon and maturity read the booked record, not a fresh formula. */
{
  const src = readFileSync(new URL('../src/systems/economyEngine.js', import.meta.url), 'utf8');
  assert.match(src, /cd\.principal \* \(cd\.annualRate \/ 12\)/, 'monthly coupon reads the booked rate');
  assert.match(src, /S\.year > cd\.maturityYear/, 'maturity reads the booked record');
  assert.equal((src.match(/bankEffectiveCdRate\(S, termYears\)/g) || []).length, 1,
    'the booking calls the one shown-rate function');
}

/* The card prints the booked rate in a catalogue-rich and a capped country. */
for (const country of ['egy', 'tur']) {
  const S = createNewLifeState({ country, seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 35; S.money.cash = 5000000;
  const text = renderFinanceTabHtml(S, { finSub: 'banks' }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /High-Yield Bank Certificate/, `${country} certificate card renders`);
  assert.ok(text.includes(`${(bankEffectiveCdRate(S, 1) * 100).toFixed(1)}%`),
    `${country} printed APY is the rate Lock books`);
  for (const row of V1_CERTIFICATES[country]) {
    assert.ok(!text.includes(row.name), `${country} card does not advertise catalogue product ${row.name}`);
  }
}

console.log(`certificate one truth: ${cases} cases exact, Egypt booked 0.1666 unchanged`);
