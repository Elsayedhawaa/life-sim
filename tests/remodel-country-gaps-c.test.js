import assert from 'node:assert/strict';
import {
  V1_CERTIFICATES, V1_LOAN_PRODUCTS, V1_DIGITAL_WALLETS,
  V1_GOV_BONDS, V1_INVESTMENT_PRODUCTS, V1_PENSION_PRODUCTS, V1_CREDIT_CARDS,
} from '../src/data/megaFinanceAndMarkets.js';
import { BANKS } from '../src/data/institutions.js';
import { COUNTRIES } from '../src/data/countries.js';
import { POLICY_RATE_ANCHORS } from '../src/data/worldEvents.js';
import { CARD_COUNTRY_FIRST, cardsOnOffer, cardFirstYear } from '../src/data/cardEra.js';
import {
  overtimeRuleFor, vacationRuleFor, contractRuleFor, pensionShareFor,
  computeMonthlyNetPay, wageFactor, priceFactor, noticeAndSeveranceFor, incomeTaxNote,
} from '../src/data/economy.js';
import { PENSION_SCHEMES } from '../src/data/careerMarketData.js';
import { pensionMonthPreview } from '../src/systems/careerMarket.js';
import { eraPolicyRate } from '../src/systems/worldEvents.js';
import { consularTripFunds, CONSULAR_TOURIST_VISAS } from '../src/systems/visaMigrationEngine.js';
import { SHOP_BASKET_V780, shopPayrollV780 } from '../src/systems/businessPremises.js';
import { landNativeValueNow, setLandValueLocal } from '../src/data/megaRealEstate.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderPassportDocumentHtml } from '../src/ui/documents.js';

const ALL18 = Object.keys(COUNTRIES);
assert.equal(ALL18.length, 18);
const NEW = ['che', 'swe', 'tur'];

/* 1. Finance: the six tables that missed che/swe/tur (18 cells) now carry
   all 18 countries, with the modelled rows in the existing shapes. */
const TABLES = {
  V1_CERTIFICATES, V1_LOAN_PRODUCTS, V1_DIGITAL_WALLETS,
  V1_GOV_BONDS, V1_INVESTMENT_PRODUCTS, V1_PENSION_PRODUCTS,
};
for (const [name, table] of Object.entries(TABLES)) {
  assert.deepEqual(Object.keys(table).sort(), [...ALL18].sort(), `${name} covers all 18`);
  for (const c of NEW) assert.ok(table[c].length > 0, `${name}.${c} has rows`);
}
/* Egypt rows are untouched in shape and still present. */
assert.ok(V1_CERTIFICATES.egy.length > 0 && V1_LOAN_PRODUCTS.egy.length > 0);

/* Certificate bankIds are the country's own credit-card bankIds and exist in BANKS. */
for (const c of NEW) {
  const cardBanks = new Set(V1_CREDIT_CARDS[c].map(x => x.bankId));
  const bankIds = new Set((BANKS[c] || []).map(b => b.id));
  for (const cert of V1_CERTIFICATES[c]) {
    assert.ok(cardBanks.has(cert.bankId), `${c} cert bank ${cert.bankId} is a credit-card bankId`);
    assert.ok(bankIds.has(cert.bankId), `${c} cert bank ${cert.bankId} exists in BANKS`);
    assert.equal(cert.term, 1);
    assert.equal(cert.rates.length, 1);
  }
}

/* Rates are the 2025 policy anchor plus the stated deu spreads. */
const POLICY2025 = { che: 0.005, swe: 0.025, tur: 0.40 };
for (const c of NEW) {
  const anchors = POLICY_RATE_ANCHORS[c];
  assert.equal(anchors[anchors.length - 1][0], 2025, `${c} policy anchor ends 2025`);
  assert.equal(anchors[anchors.length - 1][1], POLICY2025[c], `${c} 2025 policy rate`);
  assert.equal(eraPolicyRate(c, 2025), POLICY2025[c]);
  const p = POLICY2025[c];
  assert.ok(Math.abs(V1_CERTIFICATES[c][0].rates[0] - (p + 0.005)) < 1e-9, `${c} cert = policy +0.5pp`);
  const loans = Object.fromEntries(V1_LOAN_PRODUCTS[c].map(l => [l.purpose, l]));
  assert.ok(Math.abs(loans.general.rate - (p + 0.06)) < 1e-9, `${c} personal = policy +6pp`);
  assert.ok(Math.abs(loans.auto.rate - (p + 0.035)) < 1e-9, `${c} auto = policy +3.5pp`);
  assert.ok(Math.abs(loans.mortgage.rate - (p + 0.01)) < 1e-9, `${c} mortgage = policy +1pp`);
  assert.equal(V1_GOV_BONDS[c][0].yield, p, `${c} 10Y bond = policy`);
  assert.equal(V1_GOV_BONDS[c][1].yield, Math.max(0, p - 0.005), `${c} 90D bill = policy -0.5pp floored`);
  const bondFund = V1_INVESTMENT_PRODUCTS[c].find(x => x.risk === 'low');
  assert.equal(bondFund.expectedReturn, p, `${c} bond fund = policy`);
  /* Amounts scale with the mid-salary ratio against deu (rounded rows). */
  const ratio = COUNTRIES[c].annualSalaryTiers2026.mid / COUNTRIES.deu.annualSalaryTiers2026.mid;
  const deuMortgage = V1_LOAN_PRODUCTS.deu.find(l => l.purpose === 'mortgage');
  assert.ok(Math.abs(loans.mortgage.maxAmount / deuMortgage.maxAmount - ratio) / ratio < 0.02,
    `${c} mortgage max scales by salary ratio ${ratio.toFixed(2)}`);
}

/* Wallets carry their launch years, so no wallet predates itself. */
assert.deepEqual(
  Object.fromEntries(NEW.map(c => [c, V1_DIGITAL_WALLETS[c].map(w => [w.name, w.launchYear])])),
  { che: [['TWINT', 2015]], swe: [['Swish', 2012]], tur: [['Papara', 2016]] },
);

/* 2. Documents: che/swe/tur passports read their own spec, not the USA one,
   and their airports stamp ZRH / ARN / IST. */
const EXPECTED_DOC = {
  che: { authority: 'FEDPOL · BERN', visaFree: '190', cover: '#C8102E', airport: 'ZRH' },
  swe: { authority: 'POLISEN · STOCKHOLM', visaFree: '190', cover: '#681D2B', airport: 'ARN' },
  tur: { authority: 'NÜFUS VE VATANDAŞLIK · ANKARA', visaFree: '115', cover: '#681D2B', airport: 'IST' },
};
for (const c of NEW) {
  const S = createNewLifeState({ country: c, seed: 5 });
  ensureExtendedState(S); S.year = 2026;
  const html = renderPassportDocumentHtml(S);
  assert.ok(html.includes(EXPECTED_DOC[c].authority), `${c} passport authority`);
  assert.ok(html.includes(`GLOBAL MOBILITY: <strong>${EXPECTED_DOC[c].visaFree}</strong>`), `${c} visaFree`);
  assert.ok(html.includes(EXPECTED_DOC[c].cover), `${c} cover colour`);
  assert.ok(!html.includes('U.S. DEPT OF STATE'), `${c} passport is not the USA spec`);
  assert.ok(!html.includes('جواز سفر') && !html.includes('اللقب') && !html.includes('الاسم'), `${c} passport carries no Arabic field labels`);
}
{
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S); S.year = 2026;
  S.tripPlans = NEW.map(c => ({ status: 'taken', country: c, name: `${c} trip`, days: 5, takenYear: 2024 }));
  const html = renderPassportDocumentHtml(S);
  assert.ok(html.includes('جواز سفر') && html.includes('اللقب') && html.includes('الاسم'), 'Egypt keeps its Arabic field labels');
  for (const c of NEW) assert.ok(html.includes(EXPECTED_DOC[c].airport), `${c} airport stamp`);
}

/* 3. Silent USA fallbacks: the tables behind them all carry 18 rows, and an
   unknown code is now loud (strict outside the browser) instead of USA. */
assert.deepEqual(Object.keys(CARD_COUNTRY_FIRST).sort(), [...ALL18].sort(), 'CARD_COUNTRY_FIRST all 18');
assert.deepEqual(Object.keys(PENSION_SCHEMES).sort(), [...ALL18].sort(), 'PENSION_SCHEMES all 18');
assert.deepEqual(Object.keys(POLICY_RATE_ANCHORS).sort(), [...ALL18].sort(), 'POLICY_RATE_ANCHORS all 18');
assert.deepEqual(Object.keys(SHOP_BASKET_V780).sort(), [...ALL18].sort(), 'SHOP_BASKET_V780 all 18');
assert.equal(SHOP_BASKET_V780.egy, 400, 'Egypt shop basket unchanged');

for (const c of NEW) {
  assert.ok(Number.isFinite(wageFactor(c, 2026)) && wageFactor(c, 2026) > 0, `${c} wageFactor own row`);
  assert.ok(Number.isFinite(priceFactor(c, 2026)) && priceFactor(c, 2026) > 0, `${c} priceFactor own row`);
  assert.ok(overtimeRuleFor(c).mult > 0 && vacationRuleFor(c).base > 0, `${c} work rules own rows`);
  assert.ok(contractRuleFor(c).weeklyHours > 0, `${c} contract own row`);
  assert.ok(noticeAndSeveranceFor(c, 5).noticeMonths >= 0, `${c} notice own row`);
  assert.ok(pensionShareFor(c).share >= 0, `${c} pension share own row`);
  assert.ok(computeMonthlyNetPay(10000, c, 2026).net > 0, `${c} tax own row`);
  assert.ok(typeof incomeTaxNote(c) === 'string' && incomeTaxNote(c).length > 0, `${c} tax note own row`);
  const S = createNewLifeState({ country: c, seed: 5 });
  ensureExtendedState(S);
  assert.equal(pensionMonthPreview(S).scheme.scheme, PENSION_SCHEMES[c].scheme, `${c} pension scheme own row`);
  assert.ok(shopPayrollV780('retail_shop', c, SHOP_BASKET_V780[c] * 1000), `${c} shop basket own row`);
}

assert.throws(() => cardsOnOffer({ country: 'xxx', year: 2026 }, V1_CREDIT_CARDS), /card-era/);
assert.throws(() => cardFirstYear({ id: 'ubs_classic', tier: 'classic' }, 'xxx'), /card-era/);
assert.throws(() => overtimeRuleFor('xxx'), /OVERTIME_RULES/);
assert.throws(() => vacationRuleFor('xxx'), /VACATION_RULES/);
assert.throws(() => contractRuleFor('xxx'), /CONTRACT_RULES/);
assert.throws(() => noticeAndSeveranceFor('xxx', 5), /NOTICE_SEVERANCE_RULES/);
assert.throws(() => pensionShareFor('xxx'), /PENSION_SHARE_OF_SOCIAL/);
assert.throws(() => computeMonthlyNetPay(1000, 'xxx', 2026), /TAX_PROFILES/);
assert.throws(() => incomeTaxNote('xxx'), /TAX_PROFILES/);
assert.throws(() => priceFactor('xxx', 2026), /WDI_CPI_SERIES/);
assert.throws(() => eraPolicyRate('xxx', 2025), /POLICY_RATE_ANCHORS/);
assert.throws(() => consularTripFunds({ country: 'egy', year: 2026 }, { id: 'nowhere', covers: [] }), /covers no country/);
/* Integration: worker A's basket rule won the overlap; unknown code is a
   named gap that strict-throws in tests and answers null in play. */
assert.throws(() => shopPayrollV780('retail_shop', 'xxx', 100000), /no shop basket for unknown country/, 'unknown shop country: no USA basket');
assert.throws(() => landNativeValueNow(null, { areaM2: 100, nativeValue: 5 }), /Missing country/);
assert.throws(() => setLandValueLocal(null, { nativeValue: 5 }), /Missing country/);
{
  const S = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(S); S.country = 'xxx';
  assert.throws(() => pensionMonthPreview(S), /PENSION_SCHEMES/);
}
/* The consular desk still prices a real spec from its own destination. */
{
  const funds = consularTripFunds({ country: 'egy', year: 2026 }, CONSULAR_TOURIST_VISAS[0]);
  assert.ok(funds.total > 0 && funds.days === 30);
}

console.log('PASS remodel-country-gaps-c');
