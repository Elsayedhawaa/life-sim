/* Weak15-A: investments / markets / tax / pension / benefits.
   The December market return is earned over the months a lot was
   held (buying in November no longer collects a full year's payout
   one month later, and a 1-unit position is no longer floored back
   to 10); payouts and realised gains are withheld at the country's
   modelled investment rate; bond lots convert on a country move and
   redenominate with the lira; pension income goes through the income
   tax bands; the state pension is built from a per-country
   contribution record with capped pensionable pay, not from years
   worked anywhere plus an invented entry salary; pension schemes
   follow their era (UK auto-enrolment 2012, Aus super 1992, 401(k)
   1981) and the top-up has an annual allowance; unemployment
   schemes exist only from their year, cover only whom they cover,
   take their share on the base their note names, and are reduced
   by other earnings. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  investInMarketAsset, liquidateMarketAsset, settleBondMaturities,
  tickMegaSystemsMonthly
} from '../src/systems/completeLifeSystems.js';
import {
  settleHouseholdMonth, convertFinancesOnCountryMove, scaleStoredTurkishLira
} from '../src/systems/economyEngine.js';
import { projectedPension } from '../src/systems/careerEducationEngine.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import {
  pensionSlipFor, pensionSchemeFor, topUpPrivatePension, applyPensionGrowth,
  ensurePension, accruePensionMonth
} from '../src/systems/careerMarket.js';
import {
  computeMonthlyNetPay, incomeTaxNote, employerPensionPctFor, pensionShareFor,
  eraLocalCost, eraUsdCost, eraDepositRates
} from '../src/data/economy.js';
import { investmentTaxRateFor } from '../src/data/megaFinanceAndMarkets.js';
import { renderFinanceTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'egy', year = 2026, month = 6, age = 36) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = age;
  S.money.cash = 100000000; S.money.savings = 0;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};

/* November T-Bills: one month held earns one month of coupon,
   withheld at the Egyptian T-Bill rate, not a full year whole. */
{
  const S = life('egy', 2026, 11);
  assert.equal(investInMarketAsset(S, 'tbill_egy', 1200000).ok, true);
  const cash0 = S.money.cash;
  S.month = 12; tickMegaSystemsMonthly(S);
  /* 1,200,000 x 26% x 1/12 = 26,000 gross, less 20% withholding. */
  assert.equal(S.money.cash - cash0, 20800,
    'a November T-Bill purchase earns one month of coupon after tax in December');
  const cash1 = S.money.cash;
  tickMegaSystemsMonthly(S);
  assert.equal(S.money.cash, cash1, 'a second December tick pays no second year');
}

/* A micro position is not floored back up to 10 every December. */
{
  const S = life('usa', 2026, 1);
  const buy = investInMarketAsset(S, 'idx_sp500', 1);
  assert.equal(buy.ok, true);
  assert.equal(buy.msg.includes('null'), false, 'a non-bond buy names no maturity: ' + buy.msg);
  assert.equal(S.journal[0].text.includes('null'), false, 'the journal line names no null maturity: ' + S.journal[0].text);
  S.month = 12; tickMegaSystemsMonthly(S);
  assert.ok(S.investments[0].valueLocal <= 2,
    `1 invested stays about 1, not 10 (got ${S.investments[0].valueLocal})`);
}

/* Investing is adult at the engine door, cash untouched. */
{
  const S = life('usa', 2026, 6, 15);
  const cash0 = S.money.cash;
  const r = investInMarketAsset(S, 'idx_sp500', 1000);
  assert.equal(r.ok, false);
  assert.equal(r.msg, 'Investing opens at 18. Nothing was bought and nothing was charged.');
  assert.equal(S.money.cash, cash0);
  assert.equal(S.investments.length, 0);
}

/* Dividend withholding and realised-gain withholding (Germany 25%). */
{
  const S = life('deu', 2026, 12);
  S.investments = [{ assetId: 'idx_sp500', name: 'S&P 500', kind: 'etf',
    valueLocal: 100000, costBasisLocal: 60000,
    lots: [{ principal: 60000, valueLocal: 100000, boughtAbs: 2025 * 12 + 12 }] }];
  const cash0 = S.money.cash;
  tickMegaSystemsMonthly(S);
  /* 100,000 x 1.5% = 1,500 gross, less 25% = 1,125. */
  assert.equal(S.money.cash - cash0, 1125, 'the dividend lands after withholding');
  const pos = S.investments[0];
  pos.valueLocal = 100000; pos.costBasisLocal = 60000;
  const cash1 = S.money.cash;
  const r = liquidateMarketAsset(S, 'idx_sp500');
  assert.equal(r.ok, true);
  /* Weak29-A repin: the 40,000 gain is withheld at 25% after the
     modelled 1,000 yearly allowance, so tax is 9,750 and 90,250
     lands, where 90,000 landed with no allowance. The sentence
     names the capital gains tax (modelled) whole. */
  assert.equal(S.money.cash - cash1, 90250, 'the gain over cost basis is withheld at 25% after the modelled allowance');
  assert.equal(r.msg, 'Sold S&P 500 US Index ETF (SPY) for 90,250 EUR after 9,750 EUR capital gains tax (modelled)!');
  assert.equal(investmentTaxRateFor('uae', 2026), 0, 'no personal investment tax in the UAE');
  assert.equal(investmentTaxRateFor('egy', 2010), 0, 'Egyptian dividend tax dates from 2014');
  assert.equal(investmentTaxRateFor('egy', 2026, 'tbill_egy'), 0.20);
}

/* Bond lots convert on a country move: maturity pays converted money. */
{
  const S = life('egy', 2026, 6);
  assert.equal(investInMarketAsset(S, 'tbill_egy', 1000000).ok, true);
  convertFinancesOnCountryMove(S, 'egy', 'usa');
  const lot = S.investments[0].lots[0];
  assert.ok(lot.principal < 100000,
    `the lot principal converts with the position (got ${lot.principal})`);
  assert.equal(lot.principal, S.investments[0].costBasisLocal);
  S.year = 2027; S.month = 6;
  const cash0 = S.money.cash;
  settleBondMaturities(S);
  assert.ok(S.money.cash - cash0 < 100000, 'maturity pays the converted principal, not 1,000,000 dollars');
}

/* Lots redenominate with the lira. */
{
  const S = life('tur', 2004, 6);
  S.investments = [{ assetId: 'bond_ust10', name: 'UST', kind: 'bond',
    valueLocal: 5000000, costBasisLocal: 5000000,
    lots: [{ principal: 5000000, valueLocal: 5000000, boughtAbs: 2004 * 12 + 6, maturityAbs: 2014 * 12 + 6 }] }];
  scaleStoredTurkishLira(S, 1 / 1000000);
  assert.equal(S.investments[0].valueLocal, 5);
  assert.equal(S.investments[0].lots[0].principal, 5, 'the lot scales with the position');
  assert.equal(S.investments[0].lots[0].valueLocal, 5);
}

/* The markets card names the tax and the holding rule, and a plain
   lot is not dressed up as a maturity. */
{
  const S = life('deu', 2026, 6);
  investInMarketAsset(S, 'idx_sp500', 10000);
  const html = renderFinanceTabHtml(S, { finSub: 'markets' });
  assert.ok(html.includes('Payouts and gains taxed at about 25% here'), 'the card names the withholding');
  assert.ok(html.includes('A December payout covers the months you held it'), 'the card names the holding rule');
  assert.ok(!/Matures/.test(html), 'an index lot has no maturity date');
}

/* The tax note quotes the era band the charge uses. */
{
  assert.ok(incomeTaxNote('gbr', 2026).includes('first £12,570 a year'));
  const note1970 = incomeTaxNote('gbr', 1970);
  assert.ok(!note1970.includes('12,570'), `1970 does not quote the 2026 threshold: ${note1970}`);
}

/* Pension income is taxed through the bands in the settlement. */
{
  const S = life('deu', 2026, 6, 67);
  S.career.retired = true; S.career.retirementCountry = 'deu';
  S.career.monthlyPension = 4000; S.career.statePensionMonthly = 4000;
  S.career.employed = false; S.career.job = null;
  settleHouseholdMonth(S);
  const part = S.money.lastMonthSummary.incomeParts.find(p => /Retirement pension/.test(p.label));
  assert.ok(part, 'the pension line is in the month summary');
  assert.ok(part.amount < 4000, `the pension lands after income tax (got ${part.amount})`);
  assert.match(part.label, /^Retirement pension, after .* income tax$/);
  assert.ok(S.money.lastMonthSummary.tax > 0, 'the pension tax is in the tax bucket');
  const expectedTax = Math.round(computeMonthlyNetPay(4000, 'deu', 2026, true, null, { profitTax: true }).incomeTax);
  assert.equal(part.amount, 4000 - expectedTax, 'the tax is the bands on the pension, no social insurance');
}

/* State pension: no invented salary on arrival, accrual per year,
   pensionable pay capped. */
{
  const S = life('gbr', 2026, 6, 66);
  S.homeCountry = 'egy'; S.legal.citizenships = ['gbr'];
  S.career.yearsExperience = 30; S.career.job = null; S.career.employed = false;
  assert.equal(projectedPension(S).monthly, 0,
    'thirty years worked abroad and no job here pays no pension here');

  const T = life('gbr', 2026, 6, 66);
  T.legal.citizenships = ['gbr'];
  T.career.pensionRecord = { gbr: { months: 12, lastGross: 4000, lastYear: 2026 } };
  T.career.job = null;
  const oneYear = projectedPension(T);
  assert.ok(oneYear.monthly > 0 && oneYear.monthly <= Math.round(4000 * 0.03),
    `one year accrues about 2.5% of pay, not 23.5% (got ${oneYear.monthly})`);

  const U = life('gbr', 2026, 6, 66);
  U.legal.citizenships = ['gbr'];
  U.career.pensionRecord = { gbr: { months: 360, lastGross: 100000, lastYear: 2026 } };
  U.career.job = { employer: 'Fixture Ltd', title: 'Director', monthlyGross: 100000 };
  const spiked = projectedPension(U);
  assert.ok(spiked.pensionableGross < 100000, 'pensionable pay is capped at three entry wages');
  assert.ok(spiked.monthly < 100000 * 0.2, 'a last-month salary spike does not set the pension');
}

/* The contribution record is written where pay landed. */
{
  const S = life('deu', 2026, 6, 40);
  S.career.employed = true;
  S.career.job = { employer: 'Fixture GmbH', title: 'Engineer', monthlyGross: 5000 };
  accruePensionMonth(S, pensionSlipFor(5000, 'deu', 2026, true));
  assert.equal(S.career.pensionRecord.deu.months, 1);
  assert.equal(S.career.pensionRecord.deu.lastGross, 5000);
}

/* Pension schemes follow their era. */
{
  assert.equal(employerPensionPctFor('aus', true, 1970), 0, 'no super guarantee in 1970');
  assert.equal(employerPensionPctFor('aus', true, 1992), 0.03);
  assert.equal(employerPensionPctFor('aus', true, 2026), 0.12);
  assert.equal(employerPensionPctFor('gbr', true, 2000), 0, 'no auto-enrolment employer minimum in 2000');
  assert.equal(employerPensionPctFor('gbr', true, 2026), 0.03);
  assert.equal(pensionShareFor('gbr', true, 2000).share, 0);
  assert.equal(pensionShareFor('gbr', true, 2026).share, 0.625);
  const slip1970 = pensionSlipFor(5000, 'usa', 1970, true);
  assert.equal(slip1970.cashOut, 0, 'no 401(k) deduction in 1970');
  assert.equal(slip1970.voluntaryEmployer, 0, 'no 401(k) match in 1970');
  const slip2026 = pensionSlipFor(5000, 'usa', 2026, true);
  assert.equal(slip2026.cashOut, 300, 'the 401(k) deducts 6% in 2026');
  assert.equal(pensionSchemeFor('aus', true, 1970).note,
    'There is no employer superannuation guarantee yet in this year; it begins in 1992. Nothing is paid into a pot for you.');
  assert.equal(pensionSchemeFor('gbr', true, 2000).canOptOut, false);
  assert.equal(pensionSchemeFor('usa', true, 1970).canOptOut, false);
}

/* The top-up has an annual allowance and an adult door. */
{
  const S = life('usa', 2026, 6, 40);
  S.money.savings = 10000000;
  const allowance = Math.round(eraUsdCost(60000, 'usa', 2026));
  assert.equal(topUpPrivatePension(S, allowance).ok, true);
  const over = topUpPrivatePension(S, 1);
  assert.equal(over.ok, false, 'the allowance cannot be walked around in slices');
  S.year = 2027;
  assert.equal(topUpPrivatePension(S, 1000).ok, true, 'a new year brings a new allowance');
  const kid = life('usa', 2026, 6, 15);
  kid.money.savings = 100000;
  assert.equal(topUpPrivatePension(kid, 1000).msg,
    'A pension top-up is an adult account. Nothing was moved.');
}

/* Pot growth follows the country and era, not a flat 4% everywhere. */
{
  const jpn = life('jpn', 2026, 6, 40);
  ensurePension(jpn).pot = 1200000;
  const gJpn = applyPensionGrowth(jpn);
  const egy = life('egy', 2026, 6, 40);
  ensurePension(egy).pot = 1200000;
  const gEgy = applyPensionGrowth(egy);
  assert.ok(gEgy > gJpn * 3, `Egyptian nominal growth follows its rates (${gEgy} vs ${gJpn})`);
  assert.ok(gJpn < Math.round(1200000 * 0.04 / 12), 'Japanese growth is under the old flat 4%');
  const expectedEgy = Math.round(1200000 * Math.min(0.14, eraDepositRates('egy', 2026).cd1Yr * 0.75) / 12);
  assert.equal(gEgy, expectedEgy);
}

/* Unemployment schemes: era, coverage, and the named base. */
{
  const employed = (country, year, gross, citizenships) => {
    const S = life(country, year, 3, 40);
    S.money.cash = 1000000;
    S.legal.citizenships = citizenships;
    S.career.employed = true;
    S.career.jobLoss ||= { lastJob: null };
    S.career.job = { employer: 'Fixture Ltd', title: 'Engineer', track: 'software',
      level: 1, monthlyGross: gross, monthsInRole: 24, monthsAtFirm: 24, performance: 80, workMode: 'normal' };
    return S;
  };
  const uae1970 = employed('uae', 1970, 15000, ['egy']);
  makeRedundant(uae1970, { force: true });
  assert.equal(uae1970.career.unemployment, null, 'ILOE does not pay in 1970');
  const uae2026 = employed('uae', 2026, 15000, ['egy']);
  makeRedundant(uae2026, { force: true });
  assert.equal(uae2026.career.unemployment.monthlyBenefit,
    Math.min(Math.round(15000 * 0.60), eraLocalCost(10000, 'uae', 2026)),
    'ILOE takes 60% of gross basic salary, capped, as its note says');
  const sauExpat = employed('sau', 2026, 12000, ['egy']);
  makeRedundant(sauExpat, { force: true });
  assert.equal(sauExpat.career.unemployment, null, 'SANED does not cover an expat');
  const sauCitizen = employed('sau', 2026, 12000, ['sau']);
  makeRedundant(sauCitizen, { force: true });
  assert.ok(sauCitizen.career.unemployment.monthlyBenefit > 0, 'SANED covers a Saudi citizen');
  const indHigh = employed('ind', 2026, 100000, ['ind']);
  makeRedundant(indHigh, { force: true });
  assert.equal(indHigh.career.unemployment, null, 'a wage over the ESIC ceiling was never insured');
  const fra = employed('fra', 2026, 4000, ['fra']);
  makeRedundant(fra, { force: true });
  assert.equal(fra.career.unemployment.monthlyBenefit, Math.round(4000 * 0.57),
    'France takes 57% of reference gross wage, as its note says');
}

/* The benefit is reduced by other earnings; the claim still runs. */
{
  const S = life('deu', 2026, 6, 40);
  S.career.employed = false; S.career.job = null;
  S.career.unemployment = { monthlyBenefit: 2000, monthsLeft: 6, startedYear: 2026, startedMonth: 5, lastEmployer: 'Fixture GmbH' };
  S.creatorChannel = { monthlyIncomeLocal: 5000 };
  settleHouseholdMonth(S);
  const part = S.money.lastMonthSummary.incomeParts.find(p => /Pay while you have no job/.test(p.label));
  assert.equal(part, undefined, 'a profitable business month pays no benefit on top');
  assert.equal(S.career.unemployment.monthsLeft, 5, 'the claim month still runs');
}

console.log('weak15-a ok');
