import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { bankLoanApproval, settleHouseholdMonth, convertFinancesOnCountryMove } from '../src/systems/economyEngine.js';
import { cardLimitInPlayerMoney, cardAvailableInPlayerMoney } from '../src/systems/recordCountry.js';
import { tickMiddleTrust } from '../src/systems/familyFortune.js';
import { convertCurrency } from '../src/data/economy.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };

function base(country = 'egy', year = 2026, age = 30) {
  const s = createNewLifeState({ country, seed: 11 });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6;
  s.money.cash = 1e9; s.money.savings = 0;
  return s;
}

/* 88,462 EGP set aside in Egypt never becomes 88,462 GBP: the trust stage
   pays the converted figure and the record keeps the rest in EGP. */
{
  const s = base('gbr', 2026, 18);
  s.homeCountry = 'egy'; s.familyTier = 'middle';
  s.familyTrust = { fundedLocal: 353848, totalLocal: 353848, releasedTotal: 0, currency: 'egy', released: { at18: false, at21: false, at25: false }, payouts: [], conditions: 'x' };
  const cash0 = s.money.cash;
  const paid = tickMiddleTrust(s);
  assert.equal(paid, 1236);
  assert.equal(s.money.cash - cash0, 1236);
  assert.equal(s.journal[0].text, 'Your small family trust paid out 1,236 GBP at 18. Your parents set it aside from their savings over the years.');
  assert.equal(s.familyTrust.fundedLocal, 265386);
  assert.equal(s.familyTrust.payouts[0].amountLocal, 1236);
  assert.equal(s.familyTrust.payouts[0].country, 'gbr');
}

/* Spouse income is converted at read in bank approval, not relabelled. */
{
  const s = base('egy', 2026, 30);
  s.career.job = { monthlyGross: 0 };
  s.relations.spouseIds = ['sp1'];
  s.people.sp1 = { id: 'sp1', alive: true, residenceCountry: 'uae', career: { monthlyIncomeNative: 10000 } };
  const a = bankLoanApproval(s, { monthlyLocal: 1000, amountLocal: 10000 });
  assert.equal(a.incomeLocal, 152022);
  assert.equal(a.msg, 'The bank approved it: 1,000 EGP a month on income of 152,022 EGP a month, credit score 680.');
}

/* A GBP card keeps its GBP limit; readers convert, a country move does
   not relabel or double-convert. */
{
  const s = base('gbr', 2026, 30);
  s.creditCards = [{ id: 'cc1', balance: 0, limit: 17000, country: 'gbr', openedYear: 2026, missedMonths: 0 }];
  assert.equal(cardLimitInPlayerMoney(s, s.creditCards[0]), 17000);
  convertFinancesOnCountryMove(s, 'gbr', 'egy');
  assert.equal(s.creditCards[0].limit, 17000);
  assert.equal(s.creditCards[0].country, 'gbr');
  s.country = 'egy';
  assert.equal(cardLimitInPlayerMoney(s, s.creditCards[0]), 1216808);
  assert.equal(cardAvailableInPlayerMoney(s, s.creditCards[0]), 1216808);
  convertFinancesOnCountryMove(s, 'egy', 'gbr');
  s.country = 'gbr';
  assert.equal(cardLimitInPlayerMoney(s, s.creditCards[0]), 17000);
  assert.equal(s.creditCards[0].limit, 17000);
}

/* Tenant deposit liability converts once on a move and keeps its stamp. */
{
  const s = base('egy', 2026, 30);
  s.housing.properties = [{ id: 'p1', name: 'Flat', country: 'egy', landlord: { deposit: { held: true, amountLocal: 100000, country: 'egy' } } }];
  convertFinancesOnCountryMove(s, 'egy', 'gbr');
  const dep = s.housing.properties[0].landlord.deposit;
  assert.equal(dep.amountLocal, Math.round(convertCurrency(100000, 'egy', 'gbr', 2026)));
  assert.equal(dep.country, 'gbr');
}

/* Insurance lapse: one grace month with a named warning, then cover
   stops in the second unpaid month. */
{
  const s = base('egy', 2026, 30);
  s.money.cash = 0; s.money.savings = 0; s.career.job = null; s.career.employed = false;
  s.insurance.health = true; s.insurance.auto = true; s.insurance.autoTier = 'tp';
  s.cars = [{ id: 'c1', name: 'Toyota Corolla', catalogId: 'car_0', country: 'egy', nativeValue: 1000000, valueLocal: 1000000, monthlyUpkeep: 0, condition: 90, boughtYear: 2024, manufYear: 2024 }];
  settleHouseholdMonth(s);
  assert.equal(s.insurance.health, true, 'grace month keeps cover');
  assert.equal(s.journal[0].text, 'Your cash is 8,558 EGP below zero, and the overdraft is not free: interest at 29.0% a year plus a 27 EGP monthly fee was charged this month. Clear it, or deep months in the red become a collections plan.'); /* weak10 repin: overdraft charge line lands first */
  assert.equal(s.journal[1].text, 'The registration on your Toyota Corolla lapsed after 2024. Renew it on the Cars screen; driving on it risks a checkpoint fine of twice the yearly renewal.', 'weak20-b registration-lapsed line names the car and the road back');
  assert.equal(s.journal[2].text, "Your car insurance premium of 2,944 EGP could not be paid this month. Cover stays on for one grace month; if next month's premium also goes unpaid, the policy lapses.");
  s.month = 7;
  settleHouseholdMonth(s);
  assert.equal(s.insurance.health, false);
  assert.equal(s.insurance.autoTier, 'none');
  assert.equal(s.journal[0].text, 'Still overdrawn by 17,408 EGP: overdraft interest at 29.0% a year and the 27 EGP fee landed again. Earning or selling something is what stops it.'); /* weak10 repin */
  assert.equal(s.journal[1].text, 'Your car insurance lapsed: the premium of 2,944 EGP went unpaid for two months in a row, so the cover has stopped. Choose cover again when you can pay the premium.');
  assert.equal(s.journal[2].text, 'Your health insurance lapsed: the premium of 770 EGP went unpaid for two months in a row, so the cover has stopped. Choose cover again when you can pay the premium.');
}

/* Loan interest ledger balanceAfter is the balance after the payment. */
{
  const s = base('egy', 2026, 30);
  s.money.cash = 10000000;
  s.money.loans = [{ id: 'l1', label: 'Test loan', balance: 120000, monthlyPayment: 10000, annualRate: 0.12, remainingMonths: 12, country: 'egy', missedMonths: 0 }];
  settleHouseholdMonth(s);
  assert.equal(s.money.loans[0].balance, 111200);
  const row = (s.ledger || []).find(e => /interest/i.test(e.label || ''));
  assert.ok(row, 'interest ledger row exists');
  assert.equal(row.balanceAfter, 111200);
}

console.log('full-review-a currency ok: 88,462 EGP trust pays 1,236 GBP, spouse income converted, GBP card limit converted at read, deposit converts once, insurance grace then lapse, loan ledger');
