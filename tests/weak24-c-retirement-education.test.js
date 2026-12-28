/* Weak24-C: retirement/education-fund residuals from weak21.
   Before (measured on efdd8224): a paid school year charged cash whole
   and never touched the named child's education fund (1,675 cash paid
   with 100,000 in the fund, fund unchanged; additions were restricted
   saving with a journal saying future withdrawals were not covered);
   every annuity was single-life unisex with no survivor option, so a
   spouse got nothing from the pot at the buyer's death; and the
   retirement card offered equity release only on the home lived in,
   a building unit was refused as "not yours", a second property
   borrowed at main-home terms with no words saying so, and unit
   equity-release debt was invisible to net worth.
   Now: the school quote names the fund/cash split and enrolment (and
   upgrade) charges exactly it, fund first, tax-free for that child's
   schooling, with modelled tax+penalty on the earnings part of a
   non-qualified withdrawal and no sibling use; a survivor annuity is
   priced below single-life by spouse age, pays a modelled 50% to the
   named spouse, is irreversible in plain words, and is read by the
   estate; equity release works on second/investment property and
   named building units at a lower LTV cap, higher rate and higher
   fees, NNEG-capped, read by net worth, sale quote and estate. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, computeNetWorthLocal } from '../src/core/schema.js';
import { ensurePension, payOutPensionPot } from '../src/systems/careerMarket.js';
import {
  childSchoolQuote, enrollChildSchoolYear, addToEducationFund,
  educationFundQuote, withdrawEducationFundNonQualified,
} from '../src/systems/educationFunding.js';
import {
  potChoiceQuote, choosePotPayout, equityReleaseQuote, takeEquityRelease,
  tickEquityReleaseMonthly, equityReleaseDebtTotal, retirementDecisionsHtml,
  survivorAnnuityFactor,
} from '../src/systems/retirementMoney.js';
import { settleUSRetirement } from '../src/systems/usRetirement.js';
import { homeSaleQuote } from '../src/systems/propertyLandlord.js';
import { estateValue } from '../src/systems/estateShares.js';
import { renderRetirementCardHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const life = (age = 40, month = 7) => {
  const S = createNewLifeState({ country: 'gbr', birthYear: 2026 - age, seed: 7, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 2026; S.month = month; S.player.age = age;
  S.money.cash = 100000; S.money.savings = 0;
  S.activeScene = null; S.sceneQueue = [];
  return S;
};
const addChild = (S, firstName, age) => {
  const kid = createPerson(S, { firstName, gender: 'f', role: 'child', birthYear: 2026 - age });
  kid.age = age; kid.residenceCountry = 'gbr'; kid.parentIds = ['player'];
  S.people[kid.id] = kid;
  S.relations.childIds = [...(S.relations.childIds || []), kid.id];
  return kid;
};
const addSpouse = (S, firstName = 'Rosie', age = 60) => {
  const wife = createPerson(S, { firstName, gender: 'f', role: 'spouse', birthYear: 2026 - age });
  wife.age = age; wife.maritalStatus = 'married'; wife.spouseIds = ['player'];
  wife.residenceCountry = 'gbr';
  S.people[wife.id] = wife; S.relations.spouseIds = [wife.id];
  return wife;
};

/* --- Education fund pays the named child's schooling, quote = charge --- */
{
  const S = life(40, 7);
  const mia = addChild(S, 'Mia', 10);
  const sib = addChild(S, 'Sana', 9);
  mia.educationFund = { balance: 1000, country: 'gbr', contributions: 1000 };
  sib.educationFund = { balance: 50000, country: 'gbr', contributions: 50000 };
  const q = childSchoolQuote(S, mia.id, 'standard');
  assert.ok(q.cost > 1000, 'fixture: the school year costs more than the fund holds');
  assert.equal(q.fromFund, 1000, 'the quote puts the whole fund first');
  assert.equal(q.cashDue, q.cost - 1000, 'and cash owes only the rest');
  assert.ok(q.fundWords.includes("Mia's education fund pays"), 'the quote names whose fund pays');
  assert.ok(q.fundWords.includes('cannot pay anyone else'), 'the restriction is in plain words');
  const cash0 = S.money.cash;
  const r = enrollChildSchoolYear(S, mia.id, 'standard');
  assert.equal(r.ok, true, r.msg);
  assert.equal(cash0 - S.money.cash, q.cashDue, 'cash charged is exactly the quoted cash part');
  assert.equal(mia.educationFund.balance, 0, 'the fund was spent on her schooling, whole');
  assert.equal(sib.educationFund.balance, 50000, "a sibling's fund is never touched");
  assert.ok(r.msg.includes('from Mia'), 'the result names the fund it drew on');
  assert.ok(S.journal.some(j => /tax-free for schooling \(modelled\)/.test(j.text || '')),
    'the journal states the modelled tax treatment');

  /* Upgrade difference is also fund-first. */
  mia.educationFund = { balance: 100000, country: 'gbr', contributions: 100000 };
  const cash1 = S.money.cash;
  const up = enrollChildSchoolYear(S, mia.id, 'international');
  assert.equal(up.ok, true, up.msg);
  assert.equal(S.money.cash, cash1, 'a covered upgrade charges no cash');
  assert.ok(mia.educationFund.balance < 100000, 'the upgrade difference came out of her fund');

  /* Insufficient cash for the cash part refuses whole, fund intact. */
  const T = life(40, 7);
  const kid = addChild(T, 'Mia', 10);
  kid.educationFund = { balance: 100, country: 'gbr', contributions: 100 };
  T.money.cash = 10;
  const refused = enrollChildSchoolYear(T, kid.id, 'standard');
  assert.equal(refused.ok, false);
  assert.ok(refused.msg.includes('education fund'), 'the refusal names the fund/cash split');
  assert.equal(kid.educationFund.balance, 100, 'a refused enrolment does not drain the fund');
  assert.equal(T.money.cash, 10, 'and charges no cash');
}

/* --- Additions track basis; non-qualified use is taxed on earnings --- */
{
  const S = life(40, 7);
  const mia = addChild(S, 'Mia', 10);
  const cash0 = S.money.cash;
  assert.equal(addToEducationFund(S, mia.id, 4000).ok, true);
  assert.equal(cash0 - S.money.cash, 4000, 'the addition is charged whole');
  assert.equal(mia.educationFund.balance, 4000);
  assert.equal(mia.educationFund.contributions, 4000, 'basis is recorded');
  assert.equal(addToEducationFund(S, 'nobody', 100).ok, false, 'no fund for a non-child');
  /* Model growth: balance above contributions is the earnings part. */
  mia.educationFund.balance = 5000;
  const q = educationFundQuote(S, mia.id, 5000, 'a car');
  assert.equal(q.qualified, false);
  assert.equal(q.earningsPart, 1000, 'only the growth is earnings');
  assert.equal(q.tax, 200, 'modelled 20% tax on the earnings part');
  assert.equal(q.penalty, 100, 'modelled 10% penalty on the earnings part');
  assert.equal(q.netLanded, 4700);
  const cash1 = S.money.cash;
  const w = withdrawEducationFundNonQualified(S, mia.id, 5000, 'a car');
  assert.equal(w.ok, true, w.msg);
  assert.equal(S.money.cash - cash1, 4700, 'cash landed is the quote, tax and penalty already off');
  assert.equal(mia.educationFund.balance, 0);
  assert.equal(mia.educationFund.taxPaid, 300, 'the tax paid is on record');
  /* Qualified quote is tax-free; legacy fund invents no earnings. */
  const legacy = addChild(S, 'Sana', 9);
  legacy.educationFund = { balance: 3000, country: 'gbr' };
  const lq = educationFundQuote(S, legacy.id, 3000, 'school');
  assert.equal(lq.tax + lq.penalty, 0, 'schooling withdrawal is tax-free (modelled)');
  const nq = educationFundQuote(S, legacy.id, 3000, 'a car');
  assert.equal(nq.earningsPart, 0, 'a legacy fund with no basis record invents no earnings');
}

/* --- Survivor annuity: priced, named, irreversible, estate-read --- */
{
  const S = life(66, 6);
  S.career.retired = true; S.career.retirementCountry = 'gbr';
  S.career.statePensionMonthly = 1000; S.career.monthlyPension = 1000;
  const wife = addSpouse(S, 'Rosie', 60);
  ensurePension(S).pot = 240000;
  const q = potChoiceQuote(S);
  assert.ok(q.annuity_level_survivor.monthly < q.annuity_level.monthly,
    'covering two lives pays less a month than single-life');
  assert.equal(q.annuity_level_survivor.survivorMonthly,
    Math.round(q.annuity_level_survivor.monthly / 2), 'the survivor figure is a modelled 50%');
  assert.equal(q.annuity_level_survivor.survivorName, wife.fullName, 'the beneficiary is named');
  assert.ok(q.annuity_level_survivor.words.includes('cannot be undone'), 'irreversibility is plain');
  assert.ok(q.annuity_level_survivor.words.includes('does not step back up'),
    'no step-up if the spouse dies first, in plain words');
  assert.ok(survivorAnnuityFactor(66, 50) < survivorAnnuityFactor(66, 66),
    'a younger spouse means a bigger cut');
  assert.ok(survivorAnnuityFactor(66, 80) > survivorAnnuityFactor(66, 66),
    'an older spouse means a smaller cut');

  assert.equal(choosePotPayout(S, 'annuity_indexed_survivor').ok, true);
  const out = payOutPensionPot(S);
  const paid = S.career.market.pension.paidOut;
  assert.equal(out.monthlyTopUp, q.annuity_indexed_survivor.monthly, 'payout charges the quoted figure');
  assert.equal(paid.survivorMonthly, q.annuity_indexed_survivor.survivorMonthly);
  assert.equal(paid.survivorName, wife.fullName);
  assert.equal(choosePotPayout(S, 'drawdown').ok, false, 'a bought survivor annuity cannot be undone');
  /* Indexed survivor figure rises with the annuity each January. */
  const surv0 = paid.survivorMonthly;
  S.year = 2027; S.month = 1; settleUSRetirement(S);
  assert.ok(paid.survivorMonthly > surv0, 'the survivor income indexes with the annuity');
  assert.equal(paid.survivorMonthly, Math.round(paid.annuityMonthly / 2), 'and stays 50% of it');
  /* The estate reads it, separate from the shares. */
  const estate = estateValue(S, 'player');
  assert.equal(estate.survivorPension.annuitySurvivor.monthly, paid.survivorMonthly,
    'the estate names the exact survivor figure');
  assert.ok(estate.survivorPension.note.includes(wife.fullName), 'and who receives it');
  assert.ok(estate.survivorPension.note.includes('not part of the estate'));
  /* The card offers both survivor options with the beneficiary named. */
  const T = life(66, 6);
  T.career.retired = true; addSpouse(T, 'Rosie', 60); ensurePension(T).pot = 240000;
  const html = renderRetirementCardHtml(T);
  assert.ok(html.includes('data-mode="annuity_level_survivor"'), 'the card offers the level survivor annuity');
  assert.ok(html.includes('data-mode="annuity_indexed_survivor"'), 'and the indexed one');
  assert.ok(html.includes('Level annuity (your life only)'), 'single-life is labelled as stopping at death');

  /* No spouse: plain refusal, no silent single-life substitution. */
  const U = life(66, 6);
  U.career.retired = true; ensurePension(U).pot = 240000;
  const noSpouse = choosePotPayout(U, 'annuity_level_survivor');
  assert.equal(noSpouse.ok, false);
  assert.ok(noSpouse.msg.includes('living spouse'), 'the refusal says why');
  assert.ok(retirementDecisionsHtml(U, x => x, null).includes('cannot be bought now'),
    'the card says the survivor option is unavailable without a spouse');

  /* Converting a drawdown balance to a survivor annuity mid-retirement. */
  const V = life(70, 6);
  V.career.retired = true; V.career.retirementCountry = 'gbr';
  V.career.statePensionMonthly = 1000; V.career.monthlyPension = 1000;
  addSpouse(V, 'Rosie', 68); ensurePension(V).pot = 240000;
  payOutPensionPot(V);
  const remaining = V.career.market.pension.paidOut.remaining;
  const quoted = potChoiceQuote(V, remaining).annuity_level_survivor;
  assert.equal(choosePotPayout(V, 'annuity_level_survivor').ok, true);
  assert.equal(V.career.market.pension.paidOut.annuityMonthly, quoted.monthly,
    'conversion charges the quoted survivor figure');
  assert.equal(V.career.market.pension.paidOut.survivorMonthly, quoted.survivorMonthly);
}

/* --- Equity release on second/investment property and building units --- */
{
  const S = life(70, 6);
  const home = { id: 'home1', name: 'Maple House', country: 'gbr', valueInPlayerMoney: 400000, conditionPct: 100 };
  const rental = { id: 'flat2', name: 'Rental Flat', country: 'gbr', valueInPlayerMoney: 300000, conditionPct: 100,
    landlord: { tenant: { personId: 'tenant1' } } };
  const block = { id: 'bldg', name: 'Harbour Block', country: 'gbr', valueInPlayerMoney: 500000, conditionPct: 100,
    units: [{ id: 'unit1', name: 'Flat 1, Harbour Block', country: 'gbr', valueInPlayerMoney: 200000, conditionPct: 100 }] };
  S.housing.properties = [home, rental, block];
  S.housing.currentHomeId = 'home1'; S.housing.mode = 'own';

  const homeQ = equityReleaseQuote(S, home);
  const rentQ = equityReleaseQuote(S, rental);
  assert.equal(homeQ.maxLtv, 0.35, 'the home lived in keeps the weak21 cap at 70');
  assert.equal(rentQ.maxLtv, 0.25, 'a second property cap is 10 points lower (modelled)');
  assert.equal(rentQ.maxBorrow, 75000, 'so 75,000 of a 300,000 rental flat');
  assert.ok(rentQ.annualRate > homeQ.annualRate, 'the investment rate is higher');
  assert.ok(equityReleaseQuote(S, rental, 50000).fees > equityReleaseQuote(S, home, 50000).fees,
    'and its fees are higher on the same amount');
  assert.equal(rentQ.occupancy, 'second_or_investment');
  assert.ok(rentQ.basisLabel.includes('tenant and lease are unaffected'),
    'a rented property says the tenant is unaffected');

  const cash0 = S.money.cash; const nw0 = computeNetWorthLocal(S);
  const q50 = equityReleaseQuote(S, rental, 50000);
  const r = takeEquityRelease(S, 'flat2', 50000);
  assert.equal(r.ok, true, r.msg);
  assert.equal(S.money.cash - cash0, q50.cashLanded, 'cash landed is the amount less quoted fees');
  assert.equal(rental.equityRelease.balance, 50000);
  assert.equal(rental.equityRelease.occupancy, 'second_or_investment');
  assert.ok(computeNetWorthLocal(S) < nw0, 'net worth falls by the fees, borrowed cash is not wealth');
  assert.equal(homeSaleQuote(S, rental).debtPayoff, 50000, 'the sale quote repays it');
  assert.equal(takeEquityRelease(S, 'flat2', 999999).ok, false, 'past the lower cap is refused whole');

  /* A named unit in a building releases; the whole building does not. */
  assert.equal(takeEquityRelease(S, 'bldg', 10000).ok, false, 'a whole building cannot release as one');
  const unitQ = equityReleaseQuote(S, block.units[0]);
  assert.equal(unitQ.maxBorrow, 50000, 'the unit borrows against its own value at the investment cap');
  const ur = takeEquityRelease(S, 'unit1', 40000);
  assert.equal(ur.ok, true, ur.msg);
  assert.equal(block.units[0].equityRelease.balance, 40000);
  assert.equal(block.units[0].equityRelease.parentId, 'bldg');
  assert.equal(equityReleaseDebtTotal(S), 90000, 'the total debt reader sees both properties');
  assert.equal(homeSaleQuote(S, block).debtPayoff, 40000, 'the building sale quote repays the unit debt');
  const estate = estateValue(S, 'player');
  assert.equal(estate.equityReleaseDebt, 90000, 'the estate names the same total debt');

  /* Roll-up and the NNEG cap apply to the unit too. */
  const before = block.units[0].equityRelease.balance;
  tickEquityReleaseMonthly(S);
  assert.ok(block.units[0].equityRelease.balance > before, 'unit debt rolls up monthly');
  block.units[0].equityRelease.balance = 199999;
  tickEquityReleaseMonthly(S);
  assert.ok(block.units[0].equityRelease.balance <= 200000,
    'the balance is capped at the unit value (modelled no-negative-equity)');
  rental.equityRelease.balance = 299999;
  tickEquityReleaseMonthly(S);
  assert.ok(rental.equityRelease.balance <= 300000, 'and at the rental flat value');

  /* The card offers every releasable property, labelled. */
  const html = retirementDecisionsHtml(S, x => x, null);
  assert.ok(html.includes('data-pid="home1"'), 'the home lived in is offered');
  assert.ok(html.includes('data-pid="flat2"') || html.includes('Equity-release debt on Rental Flat'),
    'the second property is on the card');
  assert.ok(html.includes('second or investment property'), 'labelled as such in plain words');
}

console.log('weak24-c retirement/education ok');
