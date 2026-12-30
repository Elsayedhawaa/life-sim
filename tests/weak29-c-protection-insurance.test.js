/* Weak29-C protection insurance completion. Audited on weak28
   (d4424b0a) before building: life/business/disability (weak20),
   health/car/home claims (weak15) and travel insurance (weak28)
   stood, but critical illness, income protection, death in
   service and pet insurance existed nowhere, and the travel claim
   had no quote, no pre-existing exclusion and no late-claim rule.
   Run directly: node tests/weak29-c-protection-insurance.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const econ = await import('../src/systems/economyEngine.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const dr = await import('../src/systems/debtReliefTravel.js');
const views = await import('../src/ui/views.js');
const { formatMoney } = await import('../src/data/countries.js');

function life(country = 'egy', seed = 7) {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 1; s.player.age = 35; s.money.cash = 1e7;
  return s;
}
function employed(s, wage = 20000) {
  s.career.employed = true;
  s.career.job = { monthlyGross: wage, employer: 'Test Employer', title: 'Clerk', track: 'admin' };
  return s;
}
function addChild(s, age = 20) {
  const kid = createPerson(s, { age, role: 'child', residenceCountry: s.country });
  s.people[kid.id] = kid; s.relations.childIds.push(kid.id);
  return kid;
}
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/* 1. Critical illness: age/term price the premium, era gate, quote =
      charge in the settlement, held-month cancel charged. */
{
  const s = life();
  const basic = ins.criticalIllnessQuote(s, 'basic');
  const standard = ins.criticalIllnessQuote(s, 'standard');
  const large = ins.criticalIllnessQuote(s, 'large');
  assert.equal(basic.modelled, true);
  assert.ok(large.monthlyPremium > standard.monthlyPremium
    && standard.monthlyPremium > basic.monthlyPremium,
    'a larger sum and longer term price higher');
  assert.ok(large.annualRatePct > basic.annualRatePct, 'the term itself loads the rate');
  s.player.age = 60;
  assert.ok(ins.criticalIllnessQuote(s, 'standard').monthlyPremium > standard.monthlyPremium * 4,
    'age prices the premium');
  s.player.age = 35; s.year = 1970;
  assert.equal(ins.setCriticalIllness(s, 'standard').msg,
    'Critical illness cover is not sold here in 1970; in this modelled market it arrives in 1985.');
  s.year = 2026;
  const r = cls.toggleInsurancePolicy(s, 'critical_standard');
  assert.equal(r.msg,
    `Standard critical illness cover: ${formatMoney(standard.sumAssured, 'egy')} paid to you on a named serious diagnosis — a cancer, a heart attack, a stroke or kidney failure — for ${formatMoney(standard.monthlyPremium, 'egy')} a month (modelled, priced for age 35 and a 20-year term in 2026). A diagnosis in the first 3 months pays nothing. One payout ends the policy. Cover runs to age 55.`);
  assert.equal(cls.insurancePremiumLocal(s, 'critical'), standard.monthlyPremium);
  econ.settleHouseholdMonth(s);
  assert.equal(s.insurance.critical.premiumsPaid, standard.monthlyPremium,
    'the settlement charged exactly the quoted premium, once');
  const s2 = life();
  ins.setCriticalIllness(s2, 'basic');
  const cash0 = s2.money.cash;
  const cancel = ins.setCriticalIllness(s2, 'none');
  assert.equal(cash0 - s2.money.cash, basic.monthlyPremium,
    'cancelling inside the month cover started charges that month');
  assert.ok(cancel.msg.includes('is charged now.'));
}

/* 2. Critical illness claims: waiting period, pre-existing exclusion
      by name, unmanaged decline, non-named refusal, one payout. */
{
  const s = life();
  ins.setCriticalIllness(s, 'standard');
  s.month = 2;
  s.medical.conditions = [{ id: 'lung_cancer', label: 'Lung Cancer', severity: 'critical', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  assert.equal(ins.settleCriticalIllness(s), 0, 'a diagnosis inside the waiting period pays nothing');
  assert.ok((s.journal || []).some(j => String(j.text || j) ===
    'Claim refused: lung cancer was diagnosed inside the first 3 months of this policy, the waiting period, so it pays nothing and is excluded from here (modelled). The policy still stands for the other named illnesses.'),
    'the waiting refusal is journalled whole');
  s.month = 8;
  assert.equal(ins.criticalIllnessClaimQuote(s, 'lung_cancer').preExisting, true,
    'the waiting-period diagnosis stays excluded after the window');
  assert.equal(ins.settleCriticalIllness(s), 0, 'buy-claim inside the window never becomes a payout later');

  const pre = life();
  pre.medical.conditions = [{ id: 'breast_cancer', label: 'Breast Cancer', severity: 'critical', managed: true, treatmentStatus: 'treated', sinceYear: 2024 }];
  const bought = ins.setCriticalIllness(pre, 'standard');
  assert.ok(bought.msg.includes('breast cancer is already on your record, so it is excluded: this policy never pays for it.'),
    'the pre-existing exclusion is printed before the money moves');
  pre.month = 9;
  assert.equal(ins.criticalIllnessClaimQuote(pre, 'breast_cancer').msg,
    'Claim refused: breast cancer was already on your record when this policy started, so it is excluded as pre-existing (modelled). The policy still stands for the other named illnesses.');

  const declined = life();
  declined.medical.conditions = [{ id: 'lung_cancer', label: 'Lung Cancer', severity: 'critical', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  assert.equal(ins.setCriticalIllness(declined, 'large').msg,
    'The insurer declined: lung cancer is recorded and not under treatment, so new critical illness cover is not sold against it (modelled underwriting). Treatment first, then apply again.');
  assert.equal(ins.criticalPolicy(declined), null, 'a declined application sold nothing');

  const pay = life();
  ins.setCriticalIllness(pay, 'standard');
  const sum = pay.insurance.critical.sumAssured;
  pay.month = 6;
  pay.medical.conditions = [{ id: 'heart_attack', label: 'Post Heart Attack', severity: 'critical', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  const quote = ins.criticalIllnessClaimQuote(pay, 'heart_attack');
  assert.equal(quote.payout, sum);
  const cash0 = pay.money.cash;
  assert.equal(ins.settleCriticalIllness(pay), sum, 'settlement pays the quote exactly');
  assert.equal(pay.money.cash - cash0, sum);
  assert.equal(ins.criticalPolicy(pay), null, 'one payout ends the policy');
  assert.equal(ins.settleCriticalIllness(pay), 0, 'no second claim on an ended policy');

  const unnamed = life();
  ins.setCriticalIllness(unnamed, 'basic');
  unnamed.month = 9;
  unnamed.medical.conditions = [{ id: 'dementia', label: "Alzheimer's Disease", severity: 'severe', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  assert.equal(ins.criticalIllnessClaimQuote(unnamed, 'dementia').msg,
    "alzheimer's disease is not one of the named illnesses on this policy (modelled), so it pays nothing. The named illnesses are the cancers, a heart attack, a stroke and kidney failure.");
}

/* 3. Income protection: recorded wage only, era gate, deferred
      period, and no double full pay beside wage/sick pay/benefits. */
{
  const s = employed(life());
  const standard = ins.incomeProtectionQuote(s, 'standard');
  assert.equal(standard.monthlyBenefit, 12000, '60% of the recorded 20,000 wage');
  assert.ok(ins.incomeProtectionQuote(s, 'basic').monthlyPremium < standard.monthlyPremium,
    'a longer deferred period prices cheaper');
  const noWage = life();
  assert.equal(ins.setIncomeProtection(noWage, 'standard').msg,
    'Income protection replaces a recorded wage, and no wage is on your record. It is sold while you are employed.');
  const old = employed(life()); old.year = 1965;
  assert.equal(ins.setIncomeProtection(old, 'standard').msg,
    'Income protection is not sold here in 1965; in this modelled market it arrives in 1970.');

  const r = cls.toggleInsurancePolicy(s, 'income_standard');
  assert.equal(r.msg,
    `Standard income protection: ${formatMoney(12000, 'egy')} a month, 60% of your recorded wage, after 1 deferred month unable to work, for ${formatMoney(standard.monthlyPremium, 'egy')} a month (modelled, priced for age 35 in 2026). Wages, sick pay, disability benefit and unemployment benefit come off it, so it never pays in full beside full pay. Cover runs to 65.`);
  assert.equal(cls.insurancePremiumLocal(s, 'income'), standard.monthlyPremium);
  econ.settleHouseholdMonth(s);
  assert.equal(s.insurance.income.premiumsPaid, standard.monthlyPremium,
    'the settlement charged exactly the quoted premium, once');

  s.month = 2;
  s.medical.conditions = [{ id: 'severe_depression', label: 'Severe Depression', severity: 'severe', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  assert.equal(ins.settleIncomeProtection(s), 0, 'the deferred month is unpaid');
  s.month = 3;
  assert.equal(ins.incomeProtectionQuoteMonth(s).blockedBy, null);
  assert.equal(ins.settleIncomeProtection(s), 0,
    'a wage still paid in full leaves nothing to top up: no double full pay');
  s.career.employed = false;
  s.month = 4;
  assert.equal(ins.incomeProtectionQuoteMonth(s, { disabilityPaidThisMonth: 5000 }).payable, 7000,
    'disability benefit comes off pound for pound: 5,000 + 7,000 = 60% of the wage');
  assert.equal(ins.settleIncomeProtection(s, { disabilityPaidThisMonth: 5000 }), 7000,
    'settlement pays the quote exactly');
  s.month = 5;
  assert.equal(ins.settleIncomeProtection(s, { unemploymentPaidThisMonth: 4000 }), 8000,
    'unemployment benefit comes off the same way');
  s.incomeProtectionClaim.monthsPaid = ins.INCOME_EPISODE_CAP_MONTHS;
  s.month = 6;
  assert.equal(ins.incomeProtectionQuoteMonth(s).blockedBy, 'episode cap');

  const pre = employed(life());
  pre.medical.conditions = [{ id: 'severe_depression', label: 'Severe Depression', severity: 'severe', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  const bought = ins.setIncomeProtection(pre, 'standard');
  assert.ok(bought.msg.includes('severe depression already stops you working, so that episode is excluded: this policy never pays for it.'),
    'a running episode is excluded at purchase, in plain words');
  pre.career.employed = false; pre.month = 4;
  ins.settleIncomeProtection(pre);
  pre.month = 5;
  assert.equal(ins.incomeProtectionQuoteMonth(pre).blockedBy, 'pre-existing episode, excluded at purchase');
  assert.equal(ins.settleIncomeProtection(pre), 0, 'buy-claim on a running episode pays nothing');
}

/* 4. Death in service: modelled multiple by country and era, only
      while employed, family order, estate and hand-over. */
{
  const egy = employed(life());
  const q = ins.deathInServiceQuote(egy);
  assert.equal(q.amount, 480000, 'Egypt modelled 2x a 240,000 annual salary');
  assert.equal(q.words,
    'Death in service (modelled on Egyptian social-insurance and employer death benefits): 2 times annual salary, 480,000 EGP to your spouse or eldest child if you die while in this job.');
  const gbr = employed(life('gbr'), 4000);
  assert.equal(ins.deathInServiceQuote(gbr).amount, 192000, 'UK modelled 4x');
  gbr.year = 1965;
  assert.equal(ins.deathInServiceQuote(gbr).amount, 96000, 'the era scales the multiple down');
  const jobless = life();
  assert.equal(ins.deathInServiceQuote(jobless), null, 'no job, no death in service');
  assert.equal(Object.keys(ins.DEATH_IN_SERVICE).length, 18, 'all 18 countries, no others');

  const s = employed(life('egy', 9));
  s.player.age = 40; s.money.cash = 100000;
  const kid = addChild(s, 20);
  hd.triggerPlayerDeath(s, 'of a heart attack');
  assert.equal(s.deathInServicePayout.amount, 480000);
  assert.equal(s.deathInServicePayout.beneficiaryId, kid.id);
  assert.equal(s.playerEstateRecord.settlement.deathInService.amount, 480000,
    'the frozen estate record prints it beside the estate');
  assert.equal(s.playerEstateRecord.settlement.deathInService.toEstate, false);
  assert.ok(s.playerEstateRecord.gross < 480000,
    'it is not inside the estate gross charity and tax are struck on');
  const next = hd.continueAsChild(s, kid.id);
  assert.ok((next.journal || []).some(j => String(j.text || j) ===
    `Death in service (modelled) paid ${formatMoney(480000, 'egy')} to you, outside the estate shares.`),
    'the continuing child is told the whole sentence');

  const alone = employed(life('egy', 11));
  alone.player.age = 40; alone.money.cash = 100000;
  alone.relations.spouseIds = []; alone.relations.childIds = [];
  hd.triggerPlayerDeath(alone, 'of a heart attack');
  assert.equal(alone.deathInServicePayout.beneficiaryId, null);
  assert.equal(alone.playerEstateRecord.settlement.deathInService.toEstate, true,
    'with no living spouse or child it falls into the estate, once');
}

/* 5. Pet insurance: excess, limit, waiting period, recorded bill
      only, late and double claims refused, premium bills monthly. */
{
  const s = life();
  s.pets = [{ id: 'pet1', specId: 'cat_mau', name: 'Luna', species: 'Cat', upkeepUsd: 22,
    adoptedYear: 2024, adoptedAgeYears: 1, health: 80, happiness: 75, obedience: 45 }];
  const pt = s.pets[0];
  const quote = ins.petInsuranceQuote(s, pt, 'basic');
  assert.equal(quote.modelled, true);
  const r = cls.togglePetInsurance(s, 'pet1', 'basic');
  assert.equal(r.msg,
    `Basic pet insurance for Luna: 70% of a vet bill after a ${formatMoney(quote.excess, 'egy')} excess, to ${formatMoney(quote.annualLimit, 'egy')} a year and 2 claims a year, for ${formatMoney(quote.monthlyPremium, 'egy')} a month (modelled, priced for Luna's upkeep and age in 2026). A vet bill in the first month pays nothing, the waiting period.`);
  econ.settleHouseholdMonth(s);
  assert.equal(pt.insurance.premiumsPaid, quote.monthlyPremium,
    'the settlement charged exactly the quoted premium, once');

  const vetCost = cls.petVetCostLocal(s, pt);
  const waiting = cls.takePetToVet(s, 'pet1');
  assert.ok(waiting.msg.includes('Claim refused: this policy is inside its 1-month waiting period, so Luna\'s vet bill pays nothing yet (modelled).'),
    'a waiting-period claim is refused in plain words at the vet');
  s.month = 2; s.turn += 1; pt.health = 70;
  const claimQuote = ins.petInsuranceClaimQuote(s, pt, vetCost);
  assert.equal(claimQuote.payout, Math.round((vetCost - quote.excess) * 0.7));
  const cash0 = s.money.cash;
  const vet = cls.takePetToVet(s, 'pet1');
  assert.equal(vet.msg, `Vet visit for Luna (+20 Health)! ${claimQuote.msg}`,
    'the vet settles the claim exactly as quoted');
  assert.equal(cash0 - s.money.cash, vetCost - claimQuote.payout,
    'the player carried the bill less the claim, no more');
  assert.equal(ins.claimPetInsurance(s, pt).msg,
    'That vet bill for Luna was already claimed (modelled). One claim per bill.');
  pt.lastVetBill = { idx: s.year * 12 + s.month - 3, amount: vetCost, claimed: false };
  assert.equal(ins.claimPetInsurance(s, pt).msg,
    'Claim refused: that vet bill for Luna was paid more than a month ago, so the claim is late (modelled). Claims are made with the bill, not months after it.');
  pt.lastVetBill = null;
  assert.equal(ins.petInsuranceClaimQuote(s, pt).msg,
    'No vet bill is recorded for Luna, so there is nothing to claim. The claim reads the bill the vet charged.');

  const sick = life();
  sick.pets = [{ id: 'pet2', specId: 'dog_golden', name: 'Max', species: 'Dog', upkeepUsd: 48,
    adoptedYear: 2025, adoptedAgeYears: 1, health: 30, happiness: 60, obedience: 45 }];
  assert.equal(ins.setPetInsurance(sick, sick.pets[0], 'basic').msg,
    "The insurer declined: Max's recorded health is 30%, so new pet insurance is not sold against an animal already this unwell (modelled underwriting). Vet care first, then apply again.");
  const old = life(); old.year = 1970;
  old.pets = [{ id: 'pet3', specId: 'cat_mau', name: 'Milo', species: 'Cat', upkeepUsd: 22,
    adoptedYear: 1969, adoptedAgeYears: 1, health: 80, happiness: 75, obedience: 45 }];
  assert.equal(ins.setPetInsurance(old, old.pets[0], 'basic').msg,
    'Pet insurance is not sold here in 1970; in this modelled market it arrives in 1980.');
}

/* 6. Travel claim residuals: quote = settlement, pre-existing and
      late refusals plain, loss window honoured. */
{
  const s = life('gbr'); s.player.age = 40; s.money.cash = 10000;
  s.medical.conditions = [{ id: 'asthma', label: 'Asthma', severity: 'moderate', managed: true, treatmentStatus: 'treated', sinceYear: 2020 }];
  const bought = dr.buyTravelInsurance(s, { tripCostLocal: 2000, tier: 'standard' });
  assert.ok(bought.msg.includes('Medical claims for asthma, already on your record, are excluded as pre-existing.'),
    'the exclusion is printed at purchase');
  assert.equal(dr.travelInsuranceClaimQuote(s, 'medical', 5000, { conditionId: 'asthma' }).msg,
    'Claim refused: asthma was already on your record when you bought this policy, so medical claims for it are excluded as pre-existing (modelled).');
  const q = dr.travelInsuranceClaimQuote(s, 'baggage', 5000);
  const cash0 = s.money.cash;
  const c = dr.claimTravelInsurance(s, 'baggage', 5000);
  assert.equal(c.msg, q.msg, 'settlement is the quote, whole sentence');
  assert.equal(s.money.cash - cash0, q.payoutLocal);
  const boughtAbs = s.travelProtection.policy.boughtAbs;
  assert.equal(dr.travelInsuranceClaimQuote(s, 'cancel', 1000, { lossAbs: boughtAbs - 1 }).msg,
    'Claim refused: that loss was before this policy started, so it was never covered (modelled).');
  s.month = 5; /* cover ended month 4; a month-3 loss still claims */
  assert.equal(dr.travelInsuranceClaimQuote(s, 'cancel', 1000, { lossAbs: boughtAbs + 2 }).ok, true,
    'a loss inside cover claims after cover ends, inside the deadline');
  assert.equal(dr.travelInsuranceClaimQuote(s, 'medical', 1000, { lossAbs: boughtAbs + 4 }).msg,
    'Claim refused: that loss was after this policy ended, so it was never covered (modelled 3-month cover window).');
  s.month = 8; /* past expiry + 2 */
  assert.equal(dr.travelInsuranceClaimQuote(s, 'medical', 1000, { lossAbs: boughtAbs + 2 }).msg,
    'Claim refused: claims on this policy closed 2 months after cover ended, so this claim is late (modelled).');
}

/* 7. The screens name the cover: finance panel, pet corner. */
{
  const s = employed(life());
  s.pets = [{ id: 'pet1', specId: 'cat_mau', name: 'Luna', species: 'Cat', upkeepUsd: 22,
    adoptedYear: 2024, adoptedAgeYears: 1, health: 80, happiness: 75, obedience: 45 }];
  const finance = strip(views.renderFinanceTabHtml(s, {}));
  assert.match(finance, /Standard critical illness cover/);
  assert.match(finance, /Standard income protection/);
  assert.match(finance, /Death in service \(modelled on Egyptian social-insurance and employer death benefits\): 2 times annual salary/);
  const pets = strip(views.renderPetCornerHtml(s));
  assert.match(pets, /Basic pet insurance: 70% of a vet bill after/);
}

console.log('PASS weak29-c-protection-insurance');
