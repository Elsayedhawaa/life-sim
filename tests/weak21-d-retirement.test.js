/* Weak21-D: retirement drawdown / later-life money decisions.
   Before: the pot had one fate (pot/240 fixed nominal, no growth, no
   indexation, silent exhaustion — measured 240,000 at 66 paying
   1,000/mo for exactly 240 months while the state pension indexed
   1,000 -> 2,044), no annuity/lump/equity-release/early-claim
   decision existed, retirement ages were the modern table in every
   year (a British woman retired at 66 in 1970), part-time earnings
   stacked free beside an early pension, and gifts left no record
   (five gifts of 1,000,000 in a month, estate simply shrank).
   Now: four recorded pot fates priced by the quote that charges
   them, drawdown growth + January indexation + journalled end,
   modelled equity release rolling up against the home, early claim
   at a named permanent reduction with an earnings test, era/sex
   retirement ages, a gift record with a seven-year lookback, and
   care-funding arithmetic. Legacy paidOut records keep exact old
   behaviour. All modelled figures are labelled modelled. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, computeNetWorthLocal } from '../src/core/schema.js';
import { ensurePension, payOutPensionPot } from '../src/systems/careerMarket.js';
import { settleUSRetirement, retirementIncomePreview } from '../src/systems/usRetirement.js';
import { retireFromCareer, earlyClaimQuote, projectedPension } from '../src/systems/careerEducationEngine.js';
import {
  potChoiceQuote, choosePotPayout, equityReleaseQuote, takeEquityRelease,
  tickEquityReleaseMonthly, careFundingQuote, annuityAnnualRate,
} from '../src/systems/retirementMoney.js';
import { statutoryRetirementAge } from '../src/data/economy.js';
import { givePersonalMoney } from '../src/systems/personalReceivables.js';
import { giftLookback, estateValue } from '../src/systems/estateShares.js';
import { homeSaleQuote, downsizingQuote } from '../src/systems/propertyLandlord.js';
import { renderRetirementCardHtml } from '../src/ui/views.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (country = 'gbr', year = 2026, month = 6, age = 66, gender = 'm') => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: 7, familyTier: 'middle', gender });
  ensureExtendedState(S);
  S.year = year; S.month = month; S.player.age = age; S.player.gender = gender;
  S.money.cash = 10000000; S.money.savings = 0;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const retiredWithPot = (pot, mode) => {
  const S = life();
  S.career.retired = true; S.career.retirementCountry = 'gbr';
  S.career.statePensionMonthly = 1000; S.career.monthlyPension = 1000;
  ensurePension(S).pot = pot;
  if (mode) assert.equal(choosePotPayout(S, mode).ok, true);
  return S;
};

/* Era and sex retirement ages; modern pins unchanged. */
assert.equal(statutoryRetirementAge('gbr', 'f', 1970), 60, 'a British woman retired at 60 in 1970, not 66');
assert.equal(statutoryRetirementAge('gbr', 'm', 1970), 65, 'a British man retired at 65 in 1970');
assert.equal(statutoryRetirementAge('gbr', 'f', 2026), 66, 'the modern UK age is still 66');
assert.equal(statutoryRetirementAge('nld', 'm', 1970), 65, 'a Dutch worker retired at 65 in 1970, not 67');
assert.equal(statutoryRetirementAge('fra', 'm', 2000), 60, 'France retired at 60 before the 2010 reform');
assert.equal(statutoryRetirementAge('deu', 'f', 1980), 60, 'a German woman could retire at 60 in 1980 (modelled)');
assert.equal(statutoryRetirementAge('egy', 'm', 2026), 60, 'Egypt is still 60');

/* The four fates are priced by one quote, and the quote is the charge. */
{
  const S = retiredWithPot(240000);
  const q = potChoiceQuote(S);
  assert.equal(q.drawdown.monthly, 1000, 'drawdown of 240,000 quotes 1,000 a month');
  assert.equal(q.lump25_drawdown.lump, 60000, 'the tax-free quarter of 240,000 is 60,000');
  assert.equal(q.lump25_drawdown.monthly, 750, 'the remaining 180,000 draws 750 a month');
  assert.ok(q.annuity_level.monthly > q.annuity_indexed.monthly,
    'a level annuity starts higher than an indexed one, and the quote says prices erode it');
  assert.ok(q.annuity_level.words.includes('prices erode it'), 'the level annuity quote names inflation erosion');
  assert.ok(annuityAnnualRate(85) > annuityAnnualRate(65), 'an older buyer gets more annuity per month');
  const out = payOutPensionPot(S);
  assert.equal(out.monthlyTopUp, q.drawdown.monthly, 'the payout charges the quoted drawdown figure');
}

/* Lump sum lands as cash, exactly the quoted quarter. */
{
  const S = retiredWithPot(240000, 'lump25_drawdown');
  const cash0 = S.money.cash;
  const out = payOutPensionPot(S);
  assert.equal(S.money.cash - cash0, 60000, 'the tax-free quarter lands in cash whole');
  assert.equal(out.monthlyTopUp, 750, 'and the rest draws at the quoted 750 a month');
  assert.equal(S.career.market.pension.paidOut.remaining, 180000, 'the drawdown balance is the pot less the lump');
}

/* Annuity pays for life past the drawdown horizon; level never rises,
   indexed rises in January; neither can be undone. */
{
  const S = retiredWithPot(240000, 'annuity_level');
  const out = payOutPensionPot(S);
  let paid = 0;
  for (let i = 0; i < 400; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleUSRetirement(S); paid += S.career.privateDrawdownMonthly;
  }
  assert.equal(S.career.privateDrawdownMonthly, out.monthlyTopUp,
    'the level annuity still pays its first figure 33 years on: longevity is insured, prices erode it');
  assert.ok(paid > 240000, 'living long enough, the annuity pays back more than the pot');
  assert.equal(choosePotPayout(S, 'drawdown').msg,
    'That pot already bought an annuity. An annuity cannot be undone or converted back.');

  const T = retiredWithPot(240000, 'annuity_indexed');
  const first = payOutPensionPot(T).monthlyTopUp;
  T.year = 2027; T.month = 1; settleUSRetirement(T);
  assert.ok(T.career.privateDrawdownMonthly > first, 'the indexed annuity rises in January');
}

/* New drawdown grows, indexes, warns, and journals its end. */
{
  const S = retiredWithPot(24000);
  payOutPensionPot(S);
  let total = 0; let sawWarning = false;
  for (let i = 0; i < 400 && S.career.market.pension.paidOut.remaining > 0; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
    settleUSRetirement(S); total += S.career.privateDrawdownMonthly;
    if (S.journal.some(j => /months? of payments left/.test(j.text || ''))) sawWarning = true;
  }
  assert.ok(total > 24000, `growth on the invested balance pays out more than the pot (got ${total})`);
  assert.ok(sawWarning, 'the drawdown warns before it runs out instead of stopping in silence');
  assert.ok(S.journal.some(j => /drawdown pot is now spent/.test(j.text || '')),
    'the month the pot is spent is journalled in plain words');
}

/* Converting a drawdown balance to an annuity mid-retirement. */
{
  const S = retiredWithPot(240000);
  payOutPensionPot(S);
  settleUSRetirement(S);
  const remaining = S.career.market.pension.paidOut.remaining;
  const quoted = potChoiceQuote(S, remaining).annuity_level.monthly;
  const r = choosePotPayout(S, 'annuity_level');
  assert.equal(r.ok, true);
  settleUSRetirement(S);
  assert.equal(S.career.privateDrawdownMonthly, quoted, 'the converted annuity pays the quoted figure');
}

/* Legacy paidOut (no mode) keeps exact old behaviour. */
{
  const S = life();
  S.career.retired = true; S.career.retirementCountry = 'gbr';
  S.career.statePensionMonthly = 1000; S.career.monthlyPension = 1010;
  ensurePension(S).paidOut = { pot: 25, remaining: 25, monthlyTopUp: 10, year: 2026, month: 6 };
  assert.equal(settleUSRetirement(S), 1010, 'a legacy drawdown pays its fixed figure');
  assert.equal(settleUSRetirement(S), 1010);
  assert.equal(settleUSRetirement(S), 1005, 'the final partial payment is exact, then state only');
  assert.equal(settleUSRetirement(S), 1000);
  assert.equal(retirementIncomePreview(S).private, 0, 'the preview agrees the pot is spent');
}

/* Early claim: named permanent reduction, quote = charge, gates. */
{
  const S = life('gbr', 2026, 6, 63);
  S.career.employed = true;
  S.career.job = { employer: 'Fixture Ltd', title: 'Clerk', monthlyGross: 4000 };
  S.career.pensionRecord = { gbr: { months: 360, lastGross: 4000, lastYear: 2026 } };
  const q = earlyClaimQuote(S);
  assert.equal(q.eligible, true, 'three years early is inside the modelled five-year window');
  assert.equal(q.monthsEarly, 36, 'age 63 against pension age 66 is 36 months early');
  assert.equal(q.reductionPct, 18, '36 months at a modelled 0.5% a month is an 18% permanent reduction');
  assert.equal(retireFromCareer(S).ok, false, 'early retirement is a choice, never the default button');
  const r = retireFromCareer(S, { early: true });
  assert.equal(r.ok, true);
  assert.equal(S.career.statePensionMonthly, q.stateEarly, 'the pension paid is the quoted early figure');
  assert.ok(S.career.statePensionMonthly < q.stateFull, 'and it is permanently below the full figure');
  const young = life('gbr', 2026, 6, 50);
  assert.equal(earlyClaimQuote(young).eligible, false, 'no early claim at 50');
}

/* Equity release: quote = charge, fees named, debt rolls up, capped
   by the home, read by net worth and the sale quote. */
{
  const S = life('gbr', 2026, 6, 70);
  const home = { id: 'home1', name: 'Maple House', country: 'gbr', valueInPlayerMoney: 400000, nativeValue: 400000, conditionPct: 100 };
  S.housing.properties = [home]; S.housing.currentHomeId = 'home1'; S.housing.mode = 'own';
  const q = equityReleaseQuote(S, home);
  assert.equal(q.maxLtv, 0.35, 'at 70 the modelled loan-to-value cap is 35%');
  assert.equal(q.maxBorrow, 140000, 'so 140,000 can be released from a 400,000 home');
  const cash0 = S.money.cash; const nw0 = computeNetWorthLocal(S);
  const r = takeEquityRelease(S, 'home1', 100000);
  assert.equal(r.ok, true);
  const q100 = equityReleaseQuote(S, { ...home, equityRelease: null }, 100000);
  assert.equal(S.money.cash - cash0, q100.cashLanded, 'cash landed is the amount less the quoted fees');
  assert.equal(home.equityRelease.balance, 100000, 'the debt is the amount released, fees already taken');
  assert.ok(computeNetWorthLocal(S) < nw0, 'net worth falls by the fees: borrowed cash is not wealth');
  const sale = homeSaleQuote(S, home);
  assert.equal(sale.debtPayoff, 100000, 'the sale quote repays the equity-release debt');
  const before = home.equityRelease.balance;
  tickEquityReleaseMonthly(S);
  assert.ok(home.equityRelease.balance > before, 'the debt rolls up monthly with no payment due');
  home.equityRelease.balance = 399999;
  tickEquityReleaseMonthly(S);
  assert.ok(home.equityRelease.balance <= 400000, 'the balance is capped at the home value (modelled no-negative-equity)');
  const young = life('gbr', 2026, 6, 50);
  young.housing.properties = [{ ...home, equityRelease: null }]; young.housing.currentHomeId = 'home1';
  assert.equal(takeEquityRelease(young, 'home1', 1000).msg, 'Equity release opens at 55 (modelled).');
  assert.equal(takeEquityRelease(S, 'home1', 999999).ok, false, 'releasing past the cap is refused whole');
}

/* Downsizing frees the printed figure, not the price difference. */
{
  const S = life('gbr', 2026, 6, 70);
  const home = { id: 'h', name: 'Big House', country: 'gbr', valueInPlayerMoney: 400000, conditionPct: 100 };
  const d = downsizingQuote(S, home, 250000);
  assert.equal(d.closingFee, 10000, 'the 2.5% sale closing fee is charged');
  assert.equal(d.buyingCosts, 7500, 'modelled buying costs are 3% of the cheaper home');
  assert.equal(d.cashFreed, d.netProceeds - 250000 - d.buyingCosts - d.movingCosts,
    'cash freed is sale net less price, buying costs and moving');
  assert.ok(d.cashFreed < 150000, 'downsizing frees less than the 150,000 price difference');
}

/* Gifts are recorded; the seven-year lookback tapers; a child gift
   from 55 is a named advance. */
{
  const S = life('gbr', 2026, 6, 70);
  const kid = Object.values(S.people).find(p => p.alive && p.id !== 'player');
  S.relations.childIds = [kid.id]; kid.role = 'daughter';
  const r = givePersonalMoney(S, kid.id, 500000);
  assert.equal(r.ok, true);
  assert.equal(r.advance, true, 'a gift to a child at 70 is recorded as an advance on inheritance');
  assert.equal(S.money.giftsGiven.length, 1, 'the gift itself is on record, not just a count');
  assert.equal(giftLookback(S).taxable, 500000, 'a gift this month adds back whole to the taxable estate');
  assert.equal(giftLookback(S).advances[kid.id], 500000, 'the advance is totalled against that child');
  S.year = 2030; /* four years on: 60% taper band */
  assert.equal(giftLookback(S).taxable, 300000, 'after four years the modelled taper counts 60%');
  S.year = 2034; /* eight years on */
  assert.equal(giftLookback(S).taxable, 0, 'surviving seven years takes the gift out of the estate');
  assert.equal(estateValue(S, 'player').giftsLookback.taxable, 0, 'the estate value carries the lookback');
}

/* Care funding: shortfall and cover months in plain words. */
{
  const S = life('gbr', 2026, 6, 80);
  S.career.retired = true; S.career.monthlyPension = 1500; S.career.statePensionMonthly = 1500;
  S.money.cash = 12000; S.money.savings = 0;
  const f = careFundingQuote(S, 2500);
  assert.ok(f.shortfall > 900, `care at 2,500 against a 1,500 pension leaves a real shortfall (got ${f.shortfall})`);
  assert.ok(f.coverMonths >= 10 && f.coverMonths <= 13, '12,000 of liquid money covers about a year of the gap');
  assert.ok(f.words.includes('downsizing, or releasing equity'), 'the funding words name the later choices');
  const covered = careFundingQuote(S, 1000);
  assert.equal(covered.shortfall, 0, 'care below the pension after tax is covered');
}

/* The retirement card shows the decisions with their figures. */
{
  const S = retiredWithPot(240000);
  S.housing.properties = [{ id: 'home1', name: 'Maple House', country: 'gbr', valueInPlayerMoney: 400000, nativeValue: 400000, conditionPct: 100 }];
  S.housing.currentHomeId = 'home1';
  const html = renderRetirementCardHtml(S);
  assert.ok(html.includes('data-action="pot-payout-choice"'), 'the card offers the pot choices');
  assert.ok(html.includes('data-action="equity-release"'), 'the card offers equity release on the home lived in');
  assert.ok(html.includes('modelled'), 'the figures are labelled modelled');
  const early = life('gbr', 2026, 6, 63);
  early.career.pensionRecord = { gbr: { months: 360, lastGross: 4000, lastYear: 2026 } };
  assert.ok(renderRetirementCardHtml(early).includes('data-action="retire-early"'),
    'an unemployed 63-year-old sees the early-retirement choice');
}

/* Part-time earnings before pension age reduce an early pension and
   join the tax stack; the reduction is named on the line. */
{
  const S = life('gbr', 2026, 6, 63);
  S.money.cash = 100000;
  S.career.retired = true; S.career.retirementCountry = 'gbr';
  S.career.statePensionMonthly = 2000; S.career.monthlyPension = 2000;
  S.career.earlyClaim = { age: 63, retireAge: 66, monthsEarly: 36, reductionPct: 18, year: 2026, month: 5 };
  S.money.pendingGigPay = { amount: 3000, label: 'Tutoring', payer: 'client', dueAbs: 2026 * 12 + 6 };
  settleHouseholdMonth(S);
  const part = S.money.lastMonthSummary.incomeParts.find(p => /Retirement pension/.test(p.label));
  assert.ok(part.label.includes('reduced') && part.label.includes('part-time earnings before pension age (modelled)'),
    'the earnings reduction is named on the pension line');
  assert.ok(part.amount < 2000, 'the early pension does not stack whole beside 3,000 of gig pay');
  assert.equal(S.career.monthlyPension, 2000, 'the recorded pension does not move; the reduction is this month only');
}

console.log('weak21-d retirement ok');
