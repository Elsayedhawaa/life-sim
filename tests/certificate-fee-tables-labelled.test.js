import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';
import { ANCHOR_REGISTER, anchorEntry, anchorRegisterCounts } from '../src/data/anchorRegister.js';
import { V1_CERTIFICATES } from '../src/data/megaFinanceAndMarkets.js';
import { eraDepositRates } from '../src/data/economy.js';
import { bankEffectiveCdRate, buyBankCertificate } from '../src/systems/economyEngine.js';

/* CERTS SLICE: bank/deposit certificate tables audited and labelled.
   The named catalogue (60 rows, 18 countries) is shown nowhere and booked
   nowhere; the certificate Lock books pays the eraDepositRates formula.
   che/swe/tur catalogue rows are the modelled policy-rate fill, the other
   15 countries carry no source and register invented. The card that asks
   the player to lock money says the rate is modelled. No figure moves:
   the booked rates and catalogue rows below are pinned as they stood. */

const counts = anchorRegisterCounts();
assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), ANCHOR_REGISTER.length, 'register counts add up');

const countries = Object.keys(V1_CERTIFICATES);
assert.equal(countries.length, 18, 'catalogue covers the existing 18 countries, no more');
assert.equal(countries.reduce((n, c) => n + V1_CERTIFICATES[c].length, 0), 60, '60 catalogue rows');
for (const c of countries) {
  const e = anchorEntry(`certificate-catalogue:${c}`);
  assert.ok(e, `${c} catalogue is on the register`);
  assert.equal(e.label, ['che', 'swe', 'tur'].includes(c) ? 'modelled' : 'invented',
    `${c} catalogue labelled ${e.label}, not dressed as sourced`);
  assert.match(e.basis, /not shown or booked/, `${c} entry says the catalogue is neither shown nor booked`);
  for (const row of V1_CERTIFICATES[c]) assert.ok(!row.source && !row.src, `${row.id} carries no source field to claim`);
}
assert.equal(anchorEntry('certificate-era-rate-formula')?.label, 'modelled', 'booked rate formula is modelled');
assert.equal(anchorEntry('certificate-bank-factor')?.label, 'assumed', 'bank factor clamp is an assumed design call');
assert.equal(anchorEntry('certificate-lock-amount')?.label, 'assumed', 'lock amount is assumed');
assert.equal(anchorEntry('certificate-early-break-fee')?.value, 'none charged', 'no early-break fee is charged');
assert.equal(anchorEntry('certificate-event-amounts')?.label, 'invented', 'event principals are invented typed dollars');

/* No figure moves: booked era rates and catalogue rows as they stood,
   including the gap the label does not close (Egypt catalogue 21.5-27%
   vs booked 13.9% in 2026; Turkiye catalogue 40-40.5% vs the 11% cap). */
assert.equal(eraDepositRates('egy', 2026).cd1Yr, 0.139, 'Egypt booked 1yr rate unchanged');
assert.equal(eraDepositRates('tur', 2026).cd1Yr, 0.11, 'Turkiye booked rate still capped at 11%');
assert.equal(V1_CERTIFICATES.egy[0].rates[0], 0.215, 'Egypt catalogue row unchanged');
assert.equal(V1_CERTIFICATES.tur[0].rates[0], 0.405, 'Turkiye catalogue row unchanged');
assert.equal(V1_CERTIFICATES.egy[0].earlyPenalty, 0.095, 'dead early-penalty column unchanged, not silently charged');

/* The spend moment says so, in both a catalogue-rich and a capped country,
   and the APY printed is the rate the booking pays. */
for (const country of ['egy', 'tur']) {
  const S = createNewLifeState({ country, seed: 4 });
  ensureExtendedState(S);
  S.year = 2026; S.player.age = 35; S.money.cash = 5000000;
  const html = renderFinanceTabHtml(S, { finSub: 'banks' });
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /High-Yield Bank Certificate/, `${country} certificate card renders`);
  assert.match(text, /This rate is modelled, not a published bank rate/, `${country} card labels the rate modelled`);
  assert.match(text, /No bank's published certificate rate is on the record/, `${country} card says why`);
  assert.ok(text.includes(`${(bankEffectiveCdRate(S, 1) * 100).toFixed(1)}%`), `${country} printed APY is the booked rate`);
  const before = S.money.cash;
  const res = buyBankCertificate(S, 100000, 1);
  assert.ok(res.ok, `${country} certificate books`);
  assert.equal(S.money.cash, before - 100000, `${country} principal leaves cash, no fee on top`);
  assert.equal(S.money.certificates.at(-1).annualRate, Number(bankEffectiveCdRate(S, 1).toFixed(4)),
    `${country} booked rate is the printed rate`);
}
console.log('Certificate tables: 60 catalogue rows over 18 countries registered (15 invented, che/swe/tur modelled), era formula modelled, bank factor/lock amount assumed, no break fee charged, card labels the rate modelled, no figure moved');
