/* Two-lives playtest, slice B — money bugs. Whole sentences and whole
   records, not substrings that could pass on the wrong line. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, netWorthLines, computeNetWorthLocal,
  propertyDebtPrincipalLocal, propertyInstalmentsTotalLocal } from '../src/core/schema.js';
import { computeZakatDueLocal, payAnnualZakat, zakatBasisLine, payCreditCard, closeCreditCard,
  requestCardLimitIncrease, joinGamiyaCircle } from '../src/systems/completeLifeSystems.js';
import { goldSaleQuote, sellGold21k, goldGramsHeld, settleHouseholdMonth, repayPropertyDebtEarly,
  eraPriceLocal, buyBankCertificate, fundBusinessFromOwner, renewCarRegistration } from '../src/systems/economyEngine.js';
import { homeSaleQuote, payDepositOut } from '../src/systems/propertyLandlord.js';
import { takeBusinessLoan, businessLoanChoiceAmount } from '../src/systems/businessLoans.js';
import { techAction } from '../src/systems/techStartup.js';
import { carResaleLocal } from '../src/systems/carResale.js';
import { settleGameDivorce, recordMarriageAssets } from '../src/systems/divorceModel.js';
import { playerLeaseRefundPreview } from '../src/systems/playerTenancy.js';
import { nafisTopUpFor, salaryNetFor } from '../src/systems/moneyTruth.js';
import { creditCardLimitLocal, nafisTopUpLocal } from '../src/data/economy.js';
import { weddingCostQuote } from '../src/systems/marriageFamilyEngine.js';
import { closePlayerLease } from '../src/systems/playerTenancy.js';
import { syncTenantName, notifyTenantOfSale } from '../src/systems/propertyLandlord.js';
import { treatmentCostQuote, treatmentCostLocal } from '../src/systems/mortalityModel.js';
import { scholarshipWinChance } from '../src/systems/careerEducationEngine.js';
import { recordEducationFeeCharge } from '../src/systems/educationFunding.js';
import { resolveSeed } from '../src/systems/familyFortune.js';
import { formatMoney } from '../src/data/countries.js';

function adult(country = 'deu', seed = 7) {
  const S = createNewLifeState({ seed, country, birthYear: 1995, gender: 'f' });
  ensureExtendedState(S);
  S.player.age = 31; S.year = 2026; S.month = 6;
  S.money.cash = 50000; S.money.savings = 0;
  return S;
}

/* Mortgage: principal owed today is not the sum of future instalments,
   and net worth deducts the principal plus every other liability. */
{
  const S = adult();
  const prop = { id: 'home1', name: 'Flat', country: 'deu', valueInPlayerMoney: 300000,
    installmentRemaining: 240000, installmentMarkupShare: 0.25, monthsLeft: 240 };
  S.housing.properties = [prop];
  assert.equal(propertyDebtPrincipalLocal(prop), 180000);
  assert.equal(propertyInstalmentsTotalLocal(prop), 240000);
  S.money.loans = [{ id: 'l1', label: 'Loan', balance: 5000, country: 'deu' }];
  S.creditCards = [{ id: 'c1', name: 'Card', balance: 2000, limit: 5000, country: 'deu' }];
  const lines = netWorthLines(S);
  const byId = Object.fromEntries(lines.map(l => [l.id, l.value]));
  assert.equal(byId['home:home1'], 120000, 'home equity is value less principal, not less all instalments');
  assert.equal(byId.loans, -5000);
  assert.equal(byId.creditCards, -2000);
  assert.equal(computeNetWorthLocal(S), lines.reduce((n, l) => n + l.value, 0));
}

/* Zakat: basis itemised, certificates in, debts out, once a year. */
{
  const S = adult('uae');
  S.player.religion = 'muslim';
  S.money.cash = 200000; S.money.savings = 50000;
  S.money.certificates = [{ id: 'cd1', principal: 40000, country: 'uae' }];
  S.money.goldGrams21k = 0; S.investments = [{ valueLocal: 10000 }];
  S.money.loans = [{ id: 'l1', label: 'Loan', balance: 30000, country: 'uae' }];
  const z = computeZakatDueLocal(S);
  /* Weak31-A: profit-share (Islamic) savings join the zakat basis;
     none held here, so the exact shape carries islamicSavings: 0 and
     the zakatable total below is unchanged. */
  assert.deepEqual(z.basis, { cash: 200000, savings: 50000, islamicSavings: 0, certificates: 40000, gold: 0, investments: 10000 });
  assert.equal(z.debts, 30000);
  assert.equal(z.zakatable, 270000);
  assert.equal(z.due, 6750);
  assert.equal(zakatBasisLine(S, z),
    `Basis: cash ${formatMoney(200000, 'uae')}, savings ${formatMoney(50000, 'uae')}, certificates ${formatMoney(40000, 'uae')}, gold ${formatMoney(0, 'uae')}, investments ${formatMoney(10000, 'uae')}, less debts owed ${formatMoney(30000, 'uae')} = ${formatMoney(270000, 'uae')} zakatable; nisab ${formatMoney(z.nisabLocal, 'uae')} (85g of 24K gold); 2.5% is ${formatMoney(6750, 'uae')}. Paid once a calendar year, in any month you choose. The game does not track how long each amount has been held, so this is an estimate, not a personal ruling.`);
  const cashBefore = S.money.cash;
  assert.equal(payAnnualZakat(S).ok, true);
  assert.equal(S.money.cash, cashBefore - 6750);
  assert.deepEqual(S.credentials.zakatLastPaidAt, { year: 2026, month: 6 });
  assert.equal(payAnnualZakat(S).ok, false, 'a second payment in the same calendar year is refused');
  assert.equal(S.money.cash, cashBefore - 6750);
}

/* Pay: salary plus Nafis reconciles on the payslip figures. */
{
  const S = adult('uae');
  S.legal.citizenships = ['uae'];
  S.career.employed = true;
  S.career.job = { title: 'Clerk', monthlyGross: 8000, workMode: 'normal' };
  S.education.degrees = ['business'];
  const expected = nafisTopUpLocal({ hasDegree: true, childCount: 0, year: 2026 });
  assert.ok(expected > 0);
  assert.equal(nafisTopUpFor(S), expected);
  const slip = salaryNetFor(S);
  assert.equal(slip.nafisTopUp, expected);
  assert.equal(slip.totalTakeHome, slip.net + expected);
}

/* Gold: the quote is the charge, tenths sell, one record. */
{
  const S = adult('uae');
  S.money.goldGrams21k = 7.5;
  const q = goldSaleQuote(S, 7);
  assert.equal(q.grams, 7);
  /* Weak7 integration: fractional gold (slice A) leaves float dust on
     2dp money — quote=charge to half a cent, not bit-exact. */
  assert.ok(Math.abs((q.gross - q.spread) - q.proceeds) <= 0.005, 'gross less spread is proceeds to half a cent');
  const cashBefore = S.money.cash;
  const r = sellGold21k(S, 7);
  assert.equal(r.ok, true);
  assert.ok(Math.abs((S.money.cash - cashBefore) - q.proceeds) <= 0.005, 'cash received is the quoted proceeds to half a cent');
  assert.equal(goldGramsHeld(S), 0.5);
  assert.equal(r.msg, `Sold 7g for ${formatMoney(q.proceeds, 'uae')}.`);
}

/* Wedding: quoted guest gifts are inside netCashNeeded. */
{
  const S = adult('deu');
  const partner = Object.values(S.people).find(p => p && p.id !== 'player' && p.alive);
  partner.rel = { ...(partner.rel || {}), affection: 80 };
  S.marriage.engagement = { partnerId: partner.id, mahrPrompt: 0, mahrDeferred: 0 };
  const q = weddingCostQuote(S);
  assert.ok(q.guestGifts > 0, 'guest envelopes are quoted, not a surprise');
  assert.equal(q.netCashNeeded, q.cashNeeded - q.mahrReceived - q.guestGifts);
  for (const v of q.venues) assert.equal(v.netCashNeeded, v.cashNeeded - v.mahrReceived - v.guestGifts);
}

/* Home purchase cash: the deposit refund names its parts. */
{
  const S = adult('deu');
  S.housing.mode = 'rent'; S.housing.currentHomeId = 'rented1';
  S.housing.playerLease = { id: 'lease1', status: 'active', deposit: 1000, country: 'deu',
    rentArrears: 200, damage: [{ id: 'd1', label: 'Door', cost: 235, status: 'open', playerCaused: true, recorded: true }],
    landlord: 'Herr Schmidt', homeId: 'rented1' };
  const cashBefore = S.money.cash;
  const r = closePlayerLease(S);
  assert.equal(r.refundedLocal, 565);
  assert.equal(S.money.cash - cashBefore, 565);
  assert.equal(S.journal[0].text,
    `Your rental deposit came back: ${formatMoney(1000, 'deu')} was held, ${formatMoney(200, 'deu')} went against unpaid rent, ${formatMoney(235, 'deu')} was kept for damage, and ${formatMoney(565, 'deu')} was refunded to your cash.`);
}

/* Tenant surname follows the person; sale notice names the transfer. */
{
  const S = adult('deu');
  const tenantPerson = Object.values(S.people).find(p => p && p.id !== 'player' && p.alive);
  tenantPerson.fullName = 'Anna Weber';
  const prop = { id: 'flat1', name: 'Flat 1', unitLabel: 'Flat 1', country: 'deu',
    landlord: { tenant: { personId: tenantPerson.id, name: 'Anna Klein' },
      lease: { monthsLeft: 8, signedRentLocal: 900 },
      deposit: { held: true, amountLocal: 1800 } } };
  assert.equal(syncTenantName(S, prop), 'Anna Weber');
  assert.equal(prop.landlord.tenant.previousName, 'Anna Klein');
  const line = notifyTenantOfSale(S, prop, 'Buyer GmbH');
  assert.equal(line,
    `Anna Weber was notified of the sale of Flat 1: the rental contract transfers to Buyer GmbH unchanged, with 8 months left on the lease at ${formatMoney(900, 'deu')} a month, and the ${formatMoney(1800, 'deu')} deposit held is handed to the new owner, not kept.`);
  assert.deepEqual(prop.landlord.tenant.saleNoticeAt, { year: 2026, month: 6 });
}

/* Card limit grows with pay, age and score, inside the cap. */
{
  const young = creditCardLimitLocal({ monthlyGross: 3000, age: 22, score: 650, floor: 1000, cap: 50000 });
  const older = creditCardLimitLocal({ monthlyGross: 9000, age: 45, score: 780, floor: 1000, cap: 50000 });
  assert.ok(older > young * 3, `limit grows with income/age/score: ${young} -> ${older}`);
  assert.equal(creditCardLimitLocal({ monthlyGross: 999999, age: 60, score: 850, floor: 1000, cap: 50000 }), 50000);
}

/* Health cover: discount visible and applied on both routes. */
{
  const S = adult('deu');
  const cond = { id: 'test_cond', treatmentUsd2026: 10000 };
  const noCover = treatmentCostQuote(S, cond, 'private');
  S.insurance.health = true;
  const covered = treatmentCostQuote(S, cond, 'private');
  assert.equal(covered.fullBill, noCover.fullBill);
  assert.equal(covered.coverPays + covered.youPay, covered.routeBill);
  assert.ok(covered.youPay < noCover.youPay);
  const pubNoCover = (() => { S.insurance.health = false; return treatmentCostQuote(S, cond, 'public'); })();
  S.insurance.health = true;
  const pubCovered = treatmentCostQuote(S, cond, 'public');
  assert.ok(pubCovered.youPay < pubNoCover.youPay, 'cover discounts the public route too');
  assert.equal(treatmentCostLocal(S, cond, 'public'), pubCovered.youPay);
}

/* Scholarship odds move with the margin over the bar. */
{
  const S = adult('uae');
  const sch = { minScore: 80, acceptanceRate: 0.2 };
  S.education.highSchoolScore = 80;
  const scraping = scholarshipWinChance(S, sch);
  S.education.highSchoolScore = 98;
  const strong = scholarshipWinChance(S, sch);
  assert.ok(strong > scraping * 1.5, `odds rise with margin: ${scraping} -> ${strong}`);
  assert.ok(strong < 1 && scraping > 0);
}

/* Family-paid fees leave a named record and never touch cash. */
{
  const S = adult('uae');
  const cashBefore = S.money.cash;
  const row = recordEducationFeeCharge(S, { amount: 12000, payer: 'family', institution: 'Test University', period: 'university year 2026' });
  assert.deepEqual(row, { year: 2026, month: 6, amount: 12000, payer: 'family',
    school: 'Test University', schoolYear: 'university year 2026', country: 'uae' });
  assert.equal(S.money.cash, cashBefore);
  assert.equal(S.journal[0].text,
    `Education fees: ${formatMoney(12000, 'uae')} for Test University (university year 2026), paid from your family's savings, not your cash.`);
}

/* Family seed gift lands in the company reserve, not personal cash. */
{
  const S = adult('uae');
  S.career.businesses = [{ id: 'biz1', name: 'Startup', country: 'uae', tech: { reserve: 1000, arrears: 2000 } }];
  S.familyFortune = { fundLocal: 100000, otherLocal: 0, yearlyInflowLocal: 100000,
    yearGifts: 0, giftYear: 2026, grants: [], seedOffer: { amount: 10000, year: 2026 },
    country: 'uae', tier: 'wealthy' };
  const cashBefore = S.money.cash;
  const r = resolveSeed(S, true);
  assert.equal(r.ok, true);
  assert.equal(S.money.cash, cashBefore, 'personal cash does not move');
  assert.equal(S.career.businesses[0].tech.arrears, 0, 'unpaid company bills cleared first');
  assert.equal(S.career.businesses[0].tech.reserve, 1000 + 10000 - 2000);
}

/* Startup month: loss draws the reserve, the rest is company arrears,
   personal cash is not drained; housing parts itemise the rent. */
{
  const S = adult('deu');
  S.housing.mode = 'rent'; S.housing.monthlyRent = 900; S.housing.currentHomeId = 'rented1';
  S.housing.playerLease = { id: 'lease1', status: 'active', deposit: 900, country: 'deu',
    rentArrears: 0, damage: [], landlord: 'Herr Schmidt', homeId: 'rented1' };
  S.career.businesses = [{ id: 'biz1', name: 'Startup', typeId: 'tech_founder', country: 'deu',
    figuresCurrency: 'deu', capitalInvested: 5000, monthlyRev: 0, monthlyCost: 2000,
    staff: [], employees: 0, equityOwned: 100,
    tech: { version: 1, niche: null, stage: 'idea', progress: 0, quality: 45, users: 0,
      payers: 0, price: 10, cloud: 1, fixed: 2000, office: 'home', focus: 'balanced',
      reserve: 500, arrears: 0 } }];
  const cashBefore = S.money.cash;
  settleHouseholdMonth(S);
  const biz = S.career.businesses[0];
  assert.ok(biz.tech.arrears > 0, 'unfunded startup loss stands as company arrears');
  assert.equal(biz.tech.reserve, 0, 'reserve was drawn first');
  const sum = S.money.lastMonthSummary;
  const housingSum = (sum.housingParts || []).reduce((n, l) => n + l.amount, 0);
  assert.equal(housingSum, sum.housing, 'housing parts sum to the housing total');
  assert.ok((sum.housingParts || []).some(l => l.label === 'Rent for your home' && l.amount === 900),
    'rent is itemised at the listed amount');
  assert.ok(S.money.cash > cashBefore - 5000,
    'the startup loss did not drain personal cash beyond the household month');
}

/* Collections: an unpaid month counts and garnishes above the floor. */
{
  const S = adult('deu');
  S.housing.mode = 'owned';
  S.money.cash = 20000;
  S.money.loans = [{ id: 'l1', label: 'Old loan', balance: 100000, monthlyPayment: 50000,
    annualRate: 0, remainingMonths: 20, country: 'deu', missedMonths: 3, inCollections: true }];
  settleHouseholdMonth(S);
  const loan = S.money.loans.find(l => l.id === 'l1');
  assert.equal(loan.collectionsMonths, 1, 'the unpaid collections month counts');
  assert.equal(loan.missedMonths, 4);
  assert.ok(loan.balance < 100000, 'collectors garnished cash above the protected floor');
  assert.ok(S.journal.some(j => j.text.startsWith('Collectors garnished ')),
    'the garnishment is named in the journal');
}


/* Early repayment pays principal; sale payoff is principal, not instalments. */
{
  const S = adult();
  const prop = { id: 'home2', name: 'Flat', country: 'deu', valueInPlayerMoney: 300000,
    installmentRemaining: 240000, installmentMarkupShare: 0.25, monthsLeft: 240,
    nativeInstallmentRemaining: 240000, nativeMonthlyInstallment: 1000, bankLoan: { lender: 'Bank' } };
  S.housing.properties = [prop];
  assert.equal(homeSaleQuote(S, prop).debtPayoff, 180000);
  const r = repayPropertyDebtEarly(S, 'home2', 30000);
  assert.equal(r.ok, true);
  assert.equal(r.principalLeft, 150000);
  assert.equal(prop.installmentRemaining, 200000, 'instalments fall by principal plus its interest');
  assert.equal(S.money.cash, 20000);
  assert.equal(repayPropertyDebtEarly(S, 'home2', 999999).ok, false, 'overpaying principal is refused');
  assert.equal(S.money.cash, 20000);
}

/* Card: Pay Full refuses short cash, close needs zero, limit ask once a year. */
{
  const S = adult();
  S.money.cash = 500;
  S.creditCards = [{ id: 'c9', name: 'Test Card', balance: 2000, limit: 5000, limitCap: 20000, country: 'deu', apr: 0.24, cashbackRate: 0.01 }];
  const short = payCreditCard(S, 'c9', true);
  assert.equal(short.ok, false);
  assert.equal(S.money.cash, 500, 'a refused Pay Full moves nothing');
  assert.equal(S.creditCards[0].balance, 2000);
  assert.equal(closeCreditCard(S, 'c9').ok, false, 'a card with a balance cannot close');
  S.money.cash = 5000;
  assert.equal(payCreditCard(S, 'c9', true).ok, true);
  assert.equal(S.creditCards[0].balance, 0);
  S.career.job = { title: 'Manager', monthlyGross: 9000 };
  const ask = requestCardLimitIncrease(S, 'c9');
  assert.equal(requestCardLimitIncrease(S, 'c9').ok, false, 'one limit ask a year');
  assert.equal(closeCreditCard(S, 'c9').ok, true);
  assert.equal(S.creditCards.length, 0);
}

/* Gold sells to a tenth; a dated model is priced down beside its successor. */
{
  const S = adult('uae');
  S.money.goldGrams21k = 0.5;
  assert.equal(sellGold21k(S, 0.5).ok, true);
  assert.equal(goldGramsHeld(S), 0);
  const launch = eraPriceLocal({ ...S, year: 2011 }, { priceUsd2026: 649, yearFrom: 2011, yearTo: 2014 });
  const later = eraPriceLocal({ ...S, year: 2014 }, { priceUsd2026: 649, yearFrom: 2011, yearTo: 2014 });
  assert.ok(later < launch * 0.6, `old generation priced down: ${launch} -> ${later}`);
}

/* Tenant deposit: spent deposit money never drives cash negative. */
{
  const S = adult();
  S.money.cash = 100; S.money.savings = 200;
  const r = payDepositOut(S, 1000, 'Deposit returned to Anna. Flat');
  assert.equal(r.borrowed, 700);
  assert.equal(S.money.cash, 0);
  assert.equal(S.money.savings, 0);
  assert.equal(S.money.loans.at(-1).balance, 700);
  assert.equal(S.money.loans.at(-1).label, 'Deposit owed back to a tenant');
}

/* Jam'iya: unknown tier refused; missed shares come out of the pot. */
{
  const S = adult('egy');
  assert.equal(joinGamiyaCircle(S, 'bogus', 'early').ok, false);
  assert.equal(joinGamiyaCircle(S, 'standard', 'sideways').ok, false);
  S.housing.mode = 'owned';
  S.gamiya = { active: true, name: 'Test circle', monthlyContribution: 100, potTotal: 1000,
    slotMonth: 2, currentMonth: 1, totalMonths: 10, receivedPot: false, paidTotal: 100, arrears: 300, contributionHistory: [] };
  const cashBefore = S.money.cash;
  settleHouseholdMonth(S);
  assert.equal(S.gamiya.arrears, 0, 'missed shares were taken from the pot, not paid twice');
  assert.ok(S.journal.some(j => j.text.includes('less the') && j.text.includes('shares you had missed')));
}

/* Certificate term is honoured and maturity returns principal. */
{
  const S = adult();
  const r = buyBankCertificate(S, 10000, 3);
  assert.equal(r.ok, true);
  assert.equal(S.money.certificates[0].maturityYear, 2029);
  assert.equal(buyBankCertificate(S, 1000, 0).ok, false);
  assert.equal(buyBankCertificate(S, 1000, 11).ok, false);
}

/* Business credit lands in the reserve; a second loan is refused;
   funding with a missing amount and tiny FX mint nothing. */
{
  const S = adult();
  S.money.cash = 100000;
  const biz = { id: 'biz9', name: 'Startup', typeId: 'tech_founder', country: 'deu', figuresCurrency: 'deu',
    tech: { reserve: 0, arrears: 500 } };
  S.career.businesses = [biz];
  const amt = businessLoanChoiceAmount(S, biz, 0);
  assert.ok(amt > 0);
  const cashBefore = S.money.cash;
  const loan = takeBusinessLoan(S, biz, amt, {});
  assert.equal(loan.ok, true, loan.msg);
  assert.equal(S.money.cash, cashBefore, 'loan money is not personal cash');
  assert.equal(biz.tech.arrears, 0);
  assert.equal(biz.tech.reserve, amt - 500);
  assert.equal(takeBusinessLoan(S, biz, amt, {}).ok, false, 'second loan for one business refused');
  assert.equal(techAction(S, biz, 'fund-runway', '0').ok, false);
  assert.equal(techAction(S, biz, 'fund-runway', '-5').ok, false);
}

/* Car flip next year and aged appreciation are capped below paid. */
{
  const S = adult();
  const car = { id: 'car1', name: 'Old Hatch', country: 'deu', boughtYear: 2025, manufYear: 2025,
    nativeValue: 20000, valueLocal: 20000, ledger: { price: 10000 } };
  const r = carResaleLocal(S, car);
  assert.equal(r.value, 8800);
  assert.equal(r.capped, 'held-years');
  const aged = { ...car, boughtYear: 1978, manufYear: 1978, ledger: { price: 1325 }, nativeValue: 1630, valueLocal: 1630 };
  assert.ok(carResaleLocal(S, aged).value < 1325, 'a 48-year-old car does not sell above its purchase price');
  const egy = { ...car, country: 'egy', catalogId: null };
  assert.equal(carResaleLocal({ ...S, country: 'egy' }, egy).value, 20000, 'Egyptian curve country keeps its own pricing');
}

/* Registration repeat in the same year charges once. */
{
  const S = adult('egy');
  S.cars = [{ id: 'car9', name: 'Test Car', country: 'egy', boughtYear: 2020,
    registration: { paidYear: 2026, totalPaid: 500, renewals: 1 }, ledger: { price: 300000 } }];
  const cashBefore = S.money.cash;
  assert.equal(renewCarRegistration(S, 'car9').ok, false);
  assert.equal(S.money.cash, cashBefore);
}

/* Lease refund preview counts toward the next signing. */
{
  const S = adult();
  S.housing.playerLease = { id: 'l9', status: 'active', deposit: 1000, country: 'deu', rentArrears: 100,
    damage: [{ id: 'd9', cost: 200, status: 'open', playerCaused: true, recorded: true }] };
  assert.deepEqual(playerLeaseRefundPreview(S),
    { depositHeldLocal: 1000, arrearsDeducted: 100, damageDeducted: 200, refundedLocal: 700 });
}

/* Divorce: principal debt, premarital certificate protected, gold split, once only. */
{
  const S = adult();
  const spouse = Object.values(S.people).find(p => p && p.id !== 'player' && p.alive);
  spouse.firstName = 'Ex'; spouse.career = { savingsLocal: 0 };
  const couple = { partners: ['player', spouse.id] };
  S.money.cash = 10000; S.money.savings = 0; S.money.goldGrams21k = 10;
  S.money.certificates = [{ id: 'cd9', principal: 4000, country: 'deu' }];
  recordMarriageAssets(S, couple);
  S.money.cash = 20000; S.money.goldGrams21k = 30;
  S.housing.properties = [{ id: 'hp1', name: 'Marital Flat', country: 'deu', valueInPlayerMoney: 300000,
    installmentRemaining: 240000, installmentMarkupShare: 0.25 }];
  const order = settleGameDivorce(S, spouse, couple, { assetMode: 'buyout' });
  assert.equal(order.keptAssets[0].debt, 180000, 'divorce debt is principal');
  assert.equal(S.money.goldGrams21k, 20, 'half the marital gold went to the ex');
  assert.equal(spouse.goldGrams21k, 10);
  const again = settleGameDivorce(S, spouse, couple, { assetMode: 'buyout' });
  assert.equal(again.id, order.id, 'a second settle is the same order, not a second split');
  assert.equal(S.money.goldGrams21k, 20);
}

console.log('two-lives-b money: mortgage principal, zakat basis, Nafis pay, gold quote, wedding gifts, deposit refund, tenant notice, card limit, health cover, scholarship odds, family fee lines, seed-to-reserve, startup reserve, housing parts, early repayment, card close/limit, deposit loan, jamiya arrears, certificate term, business reserve credit, car caps, registration repeat, lease preview and divorce split all reconcile.');
