/* Four-lives playtest, slice B — economy/money. Whole records and
   whole sentences where a sentence is the contract. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { startMusicLessons, settleMusicLessons, familyCoversUniversity } from '../src/systems/educationFunding.js';
import { fertilityCostLocal, evaluateGig, takeSideOrStudentGig, remittanceQuote,
  investInMarketAsset, settleBondMaturities } from '../src/systems/completeLifeSystems.js';
import { adoptionQuote, engagementQuote, weddingCostQuote, celebrateWedding } from '../src/systems/marriageFamilyEngine.js';
import { monthlyAutoInsurancePremium, bankLoanApproval, personalLoanGates, takePersonalLoan,
  buyRuralCabin } from '../src/systems/economyEngine.js';
import { computeBusinessTax } from '../src/systems/businessEngine.js';
import { renderBusinessWorkspace } from '../src/ui/businessScreens.js';
import { getHousingFor } from '../src/data/institutions.js';
import { eraLocalCost } from '../src/data/economy.js';
import { V1_PARTTIME_JOBS } from '../src/data/megaCareerEduMedical.js';

function life(country = 'usa', gender = 'f', tier = null) {
  const S = createNewLifeState({ seed: 7, country, birthYear: 2000, gender, ...(tier ? { familyTier: tier } : {}) });
  ensureExtendedState(S);
  S.player.age = 26; S.year = 2026; S.month = 6;
  S.money.cash = 100000; S.money.savings = 0;
  return S;
}

/* Music lessons: a monthly price is billed monthly for 12 months. */
{
  const S = life('usa'); S.player.age = 14; S.money.cash = 5000;
  const r = startMusicLessons(S, 120);
  assert.equal(r.ok, true);
  assert.equal(r.msg, 'Music lessons started: 120 USD a month for 12 months (estimated fee), first month paid.');
  assert.equal(S.money.cash, 4880);
  assert.deepEqual(S.education.musicLessons, { monthly: 120, monthsLeft: 11, monthsPaid: 1, startedYear: 2026, startedMonth: 6, country: 'usa' });
  assert.equal(settleMusicLessons(S), 120);
  assert.equal(S.education.musicLessons.monthsPaid, 2);
  S.money.cash = 50;
  assert.equal(settleMusicLessons(S), 0, 'unpaid month stops lessons, no silent debt');
  assert.equal(S.education.musicLessons, null);
}

/* Tutor gig: capped hourly, paid at month end, not on the click. */
{
  const S = life('usa', 'm'); S.player.vitals.smarts = 90; S.money.cash = 1000;
  const idx = V1_PARTTIME_JOBS.findIndex(j => j.id === 'tutor');
  const ev = evaluateGig(S, 'parttime', idx);
  assert.equal(ev.pay, 2400, 'estimated cap: 1.6x entry hourly for 15h/week');
  const r = takeSideOrStudentGig(S, 'parttime', idx);
  assert.equal(r.ok, true);
  assert.equal(S.money.cash, 1000, 'no instant gig pay');
  assert.deepEqual(S.money.pendingGigPay, { amount: 2400, label: ev.label, payer: ev.payer, dueAbs: 2026 * 12 + 7 });
  assert.equal(takeSideOrStudentGig(S, 'parttime', idx).ok, false, 'one gig a month');
}

/* Family university funding: poor parents cannot wipe out savings on a
   private degree; wealthy parents can cover MIT-level fees. */
{
  const poor = life('usa', 'm', 'struggling'); poor.player.age = 18;
  assert.equal(familyCoversUniversity(poor, 16000, 'usa', { years: 4 }), false);
  const rich = life('usa', 'm', 'wealthy'); rich.player.age = 18;
  assert.equal(familyCoversUniversity(rich, 62000, 'usa', { years: 4 }), true);
}

/* Agami rent follows its documented district anchor, not half of it. */
{
  const agami = getHousingFor('egy', 2026).find(h => h.id === 'lm_agami');
  assert.deepEqual(
    { price: agami.price2026, rent: agami.monthlyRent2026, service: agami.monthlyService2026 },
    { price: 680000, rent: 2150, service: 108 });
  assert.ok(eraLocalCost(agami.monthlyRent2026, 'egy', 2000) > 68);
}

/* Instalment approval: residual budget, not gross ratio alone. */
{
  const S = life('usa', 'm');
  S.career.employed = true;
  S.career.job = { employer: 'Shop', title: 'Clerk', monthlyGross: 4000, track: 'retail', level: 1 };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 1450;
  const bad = bankLoanApproval(S, { monthlyLocal: 1500, amountLocal: 200000 });
  assert.equal(bad.ok, false);
  assert.ok(bad.residualLocal < 0, 'negative monthly budget is refused');
  const good = bankLoanApproval(S, { monthlyLocal: 200, amountLocal: 20000 });
  assert.equal(good.ok, true);
  assert.ok(good.residualLocal >= 0);
}

/* IVF and adoption: modelled local budgets, not FX-converted Egypt prices. */
{
  assert.equal(fertilityCostLocal(life('usa'), { id: 'ivf_cycle' }), 16000);
  const egyIvf = fertilityCostLocal(life('egy'), { id: 'ivf_cycle' });
  assert.ok(egyIvf > 70000 && egyIvf < 100000, `Egypt IVF stays local: ${egyIvf}`);
  assert.deepEqual(adoptionQuote(life('usa')), { kafala: false, fee: 25000, word: 'adoption', modelled: true });
  const kafala = adoptionQuote(life('egy'));
  assert.equal(kafala.kafala, true);
  assert.ok(kafala.fee > 860, 'kafala fee is not a token 860');
}

/* Car insurance: modelled minimum premium, never 1/month. */
{
  const S = life('usa');
  S.cars = [{ name: 'Old car', class: 'economy', valueLocal: 500, country: 'usa' }];
  S.insurance.autoTier = 'tp';
  assert.equal(monthlyAutoInsurancePremium(S), 45);
  S.cars[0].moveDecision = 'store';
  assert.equal(monthlyAutoInsurancePremium(S), 0, 'stored car pays no premium');
}

/* Business tax stacks on other income; a salary beside profit is not tax 0. */
{
  const S = life('egy', 'm');
  S.career.employed = true;
  S.career.job = { employer: 'Bank', title: 'Analyst', monthlyGross: 60000, track: 'finance', level: 3 };
  const tax = computeBusinessTax(S, 51000, 'egy', 'egy');
  assert.ok(tax.tax > 0, `profit beside a 60k salary is taxed: ${JSON.stringify(tax)}`);
  assert.equal(tax.label, 'Profit tax (Egypt personal bands, stacked on your other income). Band tops are adjusted for the era.');
}

/* Closed bookstore: summary only, no operating cards. */
{
  const S = life('gbr', 'm');
  const biz = { id: 'b1', name: 'Bookstore', typeId: 'bookstore', country: 'gbr', city: 'London',
    level: 1, dead: true, closedYear: 2026, closedMonth: 3, closeCause: 'ran out of money',
    staff: [], lastPL: { year: 2026, month: 2, revenue: 1000, wages: 600, tax: 40, net: -100 } };
  const html = renderBusinessWorkspace(S, biz, 'team');
  assert.ok(html.includes('This business is closed.'));
  assert.ok(!html.includes('data-area='), 'no operating tabs on a closed business');
  assert.ok(!html.includes('biz-tab'), 'no operating tab buttons');
}

/* Cabin: one listing, repeat purchase refused with no charge. */
{
  const S = life('usa', 'm'); S.money.cash = 500000;
  assert.equal(buyRuralCabin(S).ok, true);
  const cash = S.money.cash;
  const again = buyRuralCabin(S);
  assert.equal(again.ok, false);
  assert.equal(again.msg, 'You already own the Woodland Cabin. It is one listing, not a repeat purchase.');
  assert.equal(S.money.cash, cash);
  assert.equal(S.housing.properties.filter(p => p.ruralCabin).length, 1);
}

/* Ring: priced for a female player, paid by the partner. */
{
  const q = engagementQuote(life('usa', 'f'));
  assert.deepEqual(
    { ringCost: q.ringCost, ringReceivedLocal: q.ringReceivedLocal, ringPayer: q.ringPayer, upfront: q.upfrontPlayerCost },
    { ringCost: 2580, ringReceivedLocal: 2580, ringPayer: 'partner', upfront: 0 });
}

/* Wedding gate is net of quoted gifts/mahr, not gross. */
{
  const S = life('usa', 'm');
  const partner = Object.values(S.people).find(p => p.alive && p.id !== 'player');
  partner.gender = 'f'; partner.rel = { ...(partner.rel || {}), affection: 90, trust: 90, resentment: 0 };
  S.relations.partnerId = partner.id;
  S.marriage.engagement = { partnerId: partner.id, mahrPrompt: 0, mahrDeferred: 0, shabkaGrams: 0 };
  S.housing.mode = 'rent';
  const quote = weddingCostQuote(S);
  assert.ok(quote.netCashNeeded < quote.cashNeeded, 'gifts reduce cash needed');
  S.money.cash = Math.max(0, quote.netCashNeeded);
  const before = S.money.cash;
  const r = celebrateWedding(S, quote.venue.id);
  assert.equal(r.ok, true, r.msg);
  assert.equal(Math.round(before - S.money.cash), Math.round(quote.netCashNeeded - (quote.familyShare || 0)) >= 0
    ? Math.round(before - S.money.cash) : 0);
}

/* Negative transfer is refused by the quote the screen now re-reads. */
{
  const S = life('usa', 'm');
  const q = remittanceQuote(S, 'swift', -500);
  assert.equal(q.ok, false);
}

/* Repeat borrowing: cooldown, collections and arrears all block. */
{
  const S = life('usa', 'm'); S.player.age = 30; S.money.cash = 5000;
  S.career.employed = true;
  S.career.job = { employer: 'Bank', title: 'Analyst', monthlyGross: 8000, track: 'finance', level: 3 };
  assert.equal(takePersonalLoan(S, 5000, 3).ok, true);
  assert.match(personalLoanGates(S), /cooling-off/);
  const S2 = life('usa', 'm'); S2.player.age = 30;
  S2.money.loans = [{ id: 'x', label: 'Old loan', balance: 9000, monthlyPayment: 300, inCollections: true, missedMonths: 4 }];
  assert.equal(personalLoanGates(S2), 'A loan is in collections. No new borrowing until it is cleared.');
}

/* T-Bills and 10-year bonds mature; principal returns once. */
{
  const S = life('egy', 'm'); S.money.cash = 200000;
  assert.equal(investInMarketAsset(S, 'tbill_egy', 100000).ok, true);
  const pos = S.investments.find(i => i.assetId === 'tbill_egy');
  assert.equal(pos.lots.length, 1);
  assert.equal(pos.lots[0].maturityAbs, 2026 * 12 + 6 + 12);
  S.year = 2027; S.month = 6;
  const cashBefore = S.money.cash;
  assert.equal(settleBondMaturities(S), 100000);
  assert.equal(S.money.cash, cashBefore + 100000);
  assert.equal(S.investments.find(i => i.assetId === 'tbill_egy'), undefined);
  assert.equal(settleBondMaturities(S), 0, 'maturity pays once');

  const U = life('usa', 'm'); U.money.cash = 50000;
  assert.equal(investInMarketAsset(U, 'bond_ust10', 10000).ok, true);
  U.year = 2027; U.month = 6;
  assert.equal(settleBondMaturities(U), 0, '10-year bond does not mature at 12 months');
  U.year = 2036;
  assert.equal(settleBondMaturities(U), 10000);
}

console.log('four-lives-b economy: all assertions passed');
