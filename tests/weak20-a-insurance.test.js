/* Weak20-A insurance completion. Residuals verified on weak19
   (40726f09) before building: no life-insurance product existed;
   the business "insurance and accounting" overhead bought no claim
   path; no disability benefit stood behind a serious illness;
   diagnostic tests and fertility cycles charged full list beside a
   health policy; and a proper home repair demanded the whole bill
   in cash before the insurer's share came back.
   Run directly: node tests/weak20-a-insurance.test.js */
import assert from 'node:assert/strict';
globalThis.localStorage = globalThis.localStorage || { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const ins = await import('../src/systems/insuranceCompletion.js');
const cls = await import('../src/systems/completeLifeSystems.js');
const econ = await import('../src/systems/economyEngine.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const { formatMoney } = await import('../src/data/countries.js');
const { V1_MED_TESTS, V1_FERTILITY_TREATMENTS } = await import('../src/data/megaCareerEduMedical.js');

function life(country = 'egy', seed = 7) {
  const s = createNewLifeState({ country, seed }); ensureExtendedState(s);
  s.year = 2026; s.month = 1; s.player.age = 35; s.money.cash = 1e7;
  return s;
}
function addChild(s, age = 10) {
  const kid = createPerson(s, { age, role: 'child', residenceCountry: s.country });
  s.people[kid.id] = kid; s.relations.childIds.push(kid.id);
  return kid;
}

/* 1. Life quote = charge, era/age/health priced, modelled labelled. */
{
  const s = life();
  const q35 = ins.lifeInsuranceQuote(s, 'standard');
  assert.equal(q35.modelled, true);
  s.player.age = 60;
  const q60 = ins.lifeInsuranceQuote(s, 'standard');
  assert.ok(q60.monthlyPremium > q35.monthlyPremium * 3,
    `age prices the premium: 35 pays ${q35.monthlyPremium}, 60 pays ${q60.monthlyPremium} for the same sum`);
  s.player.age = 35; s.year = 1970;
  const q1970 = ins.lifeInsuranceQuote(s, 'standard');
  assert.ok(q1970.sumAssured < q35.sumAssured && q1970.annualRatePct > q35.annualRatePct,
    'era prices both the sum (era salary) and the rate (era mortality loading)');
  s.year = 2026;
  s.medical.conditions = [{ id: 'heart_disease', label: 'Heart disease', managed: true, treatmentStatus: 'treated', sinceYear: 2024 }];
  assert.ok(ins.lifeInsuranceQuote(s, 'standard').monthlyPremium > q35.monthlyPremium,
    'a managed serious condition loads the premium instead of passing silently');
  s.medical.conditions = [];
  const kid = addChild(s);
  const r = cls.toggleInsurancePolicy(s, 'life_standard');
  assert.equal(r.msg,
    `Standard life cover: ${formatMoney(q35.sumAssured, 'egy')} to your beneficiary for ${formatMoney(q35.monthlyPremium, 'egy')} a month (modelled, priced for age 35 and your recorded health in 2026). It pays ${kid.fullName || kid.firstName} if you die. The first 3 months return premiums only; the full sum stands after that. Cover runs to age 80.`);
  assert.equal(cls.insurancePremiumLocal(s, 'life'), q35.monthlyPremium,
    'the Finance premium read is the quoted premium');
  econ.settleHouseholdMonth(s);
  assert.equal(s.insurance.life.premiumsPaid, q35.monthlyPremium,
    'the settlement charged exactly the quoted premium, once');
  assert.equal(s.insurance.life.paidThroughIdx, 2026 * 12 + 1);
}

/* 2. No deathbed printer: underwriting decline, contestability
      window returns premiums only, held-month cancel is charged. */
{
  const s = life();
  s.medical.conditions = [{ id: 'lung_cancer', label: 'Lung cancer', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  assert.equal(ins.setLifeInsurance(s, 'large').msg,
    'The insurer declined: lung cancer is recorded and not under treatment, so new life cover is not sold against it (modelled underwriting). Treatment first, then apply again.');
  assert.equal(ins.lifePolicy(s), null, 'a declined application sold nothing');
  s.medical.conditions = [];
  const kid = addChild(s);
  ins.setLifeInsurance(s, 'standard', kid.id);
  s.insurance.life.premiumsPaid = 430;
  const early = ins.lifeInsurancePayout(s);
  assert.equal(early.amount, 430, 'inside three months the payout is premiums back, never the sum assured');
  assert.equal(early.premiumsOnly, true);
  s.month = 5;
  assert.equal(ins.lifeInsurancePayout(s).amount, s.insurance.life.sumAssured,
    'after the window the full sum stands');
  const cash0 = s.money.cash;
  const s2 = life();
  ins.setLifeInsurance(s2, 'basic');
  const cancel = ins.setLifeInsurance(s2, 'none');
  assert.equal(s2.money.cash, cash0 - ins.lifeInsuranceQuote(s2, 'basic').monthlyPremium,
    'cancelling inside the month cover started charges that month');
  assert.ok(cancel.msg.includes('is charged now.'));
}

/* 3. Lapse: two missed premiums stop the cover, like every policy. */
{
  const s = life();
  ins.setLifeInsurance(s, 'standard');
  econ.settleHouseholdMonth(s);
  s.money.cash = 0; s.money.savings = 0; s.month = 2;
  econ.settleHouseholdMonth(s);
  assert.ok(ins.lifePolicy(s), 'one missed premium is a grace month, cover still on');
  s.month = 3; econ.settleHouseholdMonth(s);
  assert.equal(ins.lifePolicy(s), null, 'the second missed premium lapses the policy');
  assert.ok((s.journal || []).some(j => String(j.text || j).includes('Your life insurance lapsed')),
    'the lapse is journalled in plain words');
}

/* 4. Beneficiary payout at death, estate integration, hand-over. */
{
  const s = life('egy', 9);
  s.player.age = 40; s.money.cash = 500000;
  const kid = addChild(s, 20);
  ins.setLifeInsurance(s, 'standard', kid.id);
  s.month = 8; s.insurance.life.premiumsPaid = 1500;
  const sum = s.insurance.life.sumAssured;
  hd.triggerPlayerDeath(s, 'of a heart attack');
  assert.equal(s.lifeInsurancePayout.amount, sum);
  assert.equal(s.playerEstateRecord.settlement.lifeInsurance.amount, sum,
    'the frozen estate record prints the payout beside the estate');
  assert.equal(s.playerEstateRecord.settlement.lifeInsurance.toEstate, false);
  assert.ok(s.playerEstateRecord.gross < sum,
    'the payout is not inside the estate gross the charity and tax are struck on');
  const next = hd.continueAsChild(s, kid.id);
  assert.ok(next, 'hand-over proceeds');
  assert.ok((next.journal || []).some(j => String(j.text || j) ===
    `Life insurance (modelled) paid ${formatMoney(sum, 'egy')} to you as the named beneficiary, outside the estate shares.`),
    'the continuing beneficiary is told the whole sentence');
  assert.ok(next.money.cash >= sum, 'the beneficiary child actually holds the payout');

  /* No living beneficiary: it falls into the estate pool, once. */
  const s2 = life('egy', 11);
  s2.player.age = 40; s2.money.cash = 500000;
  const kid2 = addChild(s2, 20);
  ins.setLifeInsurance(s2, 'standard');
  s2.relations.childIds = []; delete s2.people[kid2.id];
  s2.month = 8;
  hd.triggerPlayerDeath(s2, 'of a heart attack');
  assert.equal(s2.lifeInsurancePayout.beneficiaryId, null);
  assert.equal(s2.playerEstateRecord.settlement.lifeInsurance.toEstate, true);
  assert.ok(s2.playerEstateRecord.gross >= s2.lifeInsurancePayout.amount,
    'with no beneficiary the payout is inside the estate gross');
}

/* 5. Business insurance: the overhead line buys a claim path with
      an excess, a cap, a waiting rule and a twelve-month door. */
{
  const { createBusiness } = await import('../src/systems/businessEngine.js');
  const { computeBusinessMonthFull } = await import('../src/systems/businessMonthly.js');
  const s = life('egy', 771);
  s.month = 3; s.money.cash = 5e7; s.city = 'Alexandria';
  const r = createBusiness(s, 'cafe', 'Test cafe', { unitId: 'comm_shop', unitLabel: 'Small shop' });
  const biz = r.biz || s.career.businesses[0];
  const quote = ins.businessInsuranceQuote(s, biz);
  assert.ok(quote.line > 0 && quote.excess === quote.line && quote.cap === quote.line * 24,
    `quote reads the charged line: line ${quote.line}, excess ${quote.excess}, cap ${quote.cap}`);
  assert.equal(quote.modelled, true);
  let claimed = null;
  for (let i = 0; i < 48 && !claimed; i++) {
    const pl = computeBusinessMonthFull(s, biz);
    if (pl.insuranceClaim) claimed = pl;
    s.month += 1; if (s.month > 12) { s.month = 1; s.year += 1; }
  }
  assert.ok(claimed, 'a claim fires inside four years of modelled months');
  const c = claimed.insuranceClaim;
  assert.ok(['fire', 'theft', 'liability'].includes(c.kind), `claim kind is fire/theft/liability: ${c.kind}`);
  assert.equal(c.excess, c.line, 'the excess settled is one month of the charged line, as quoted');
  assert.equal(c.claim, Math.min(c.line * 24, Math.round((c.gross - c.excess) * 0.85)),
    'the payout is 85% after the excess, capped, exactly as quoted');
  assert.equal(claimed.profit, claimed.revenue - claimed.costs,
    'the P&L identity still closes with the claim inside costs');
  assert.equal(claimed.net, claimed.profit - claimed.tax, 'tax was restruck on the claim month');
  assert.ok((s.journal || []).some(j => String(j.text || j).includes('The business policy inside its insurance overhead paid')),
    'the claim is journalled with its excess');
  /* Twelve-month door: the next month cannot claim again. */
  const pl2 = computeBusinessMonthFull(s, biz);
  assert.equal(pl2.insuranceClaim, undefined, 'one paid claim closes the door for twelve months');
  /* No line, no claim: a shell with no overhead charged buys nothing. */
  const shell = { id: 'shell1', name: 'Shell', country: 'egy', figuresCurrency: 'egy', foundedYear: 2020, foundedMonth: 1 };
  const fakePl = { overheads: [], other: 0, costs: 0, revenue: 0, profit: 0 };
  assert.equal(ins.settleBusinessInsuranceClaim(s, shell, fakePl), null,
    'no insurance line charged, no claim path');
}

/* 6. Disability benefit: country gates, waiting month, cap,
      earnings offset, never beside unemployment benefit. */
{
  const s = life();
  s.medical.conditions = [{ id: 'lung_cancer', label: 'Lung cancer', managed: false, treatmentStatus: 'untreated', sinceYear: 2026 }];
  const elig = ins.disabilityEligibility(s);
  assert.equal(elig.amount, 8000, 'Egypt modelled cap binds: 60% of mid pay capped at 8,000');
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'the first month is the unpaid waiting month');
  s.month = 2;
  assert.equal(ins.settleDisabilityBenefit(s), 8000, 'then the benefit pays');
  s.career.employed = true; s.career.job = { monthlyGross: 20000 };
  s.month = 3;
  assert.equal(ins.settleDisabilityBenefit(s), 0,
    'a full wage offsets the benefit to nothing; it never pays beside full pay');
  s.career.employed = false; s.career.job = null;
  s.career.unemployment = { monthsLeft: 3, monthlyBenefit: 5000 };
  s.month = 4;
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'never in the same month as unemployment benefit');
  s.career.unemployment = null;
  /* Episode cap. */
  s.disabilityBenefit.monthsPaid = elig.months;
  s.month = 5;
  assert.equal(ins.settleDisabilityBenefit(s), 0, 'the episode month cap stops it');
  /* Country gates: Singapore none; Gulf citizen-only. */
  const sg = life('sgp');
  sg.medical.conditions = s.medical.conditions;
  assert.equal(ins.disabilityEligibility(sg), null, 'Singapore has no general scheme, none is invented');
  const ae = life('uae');
  ae.medical.conditions = s.medical.conditions;
  ae.legal.citizenships = ['egy'];
  assert.equal(ins.disabilityEligibility(ae), null, 'a Gulf expatriate gets no monthly disability benefit');
  ae.legal.citizenships = ['uae'];
  assert.ok(ins.disabilityEligibility(ae)?.amount > 0, 'a Gulf citizen does');
  /* Managed and well: no benefit. */
  const well = life();
  well.medical.conditions = [{ id: 'heart_disease', label: 'Heart disease', managed: true, treatmentStatus: 'treated', sinceYear: 2024 }];
  well.player.vitals.health = 80;
  assert.equal(ins.disabilityEligibility(well), null,
    'a managed condition with good recorded health opens no benefit');
}

/* 7. Diagnostics and fertility read the cover, waiting month too. */
{
  const s = life();
  const item = V1_MED_TESTS.find(x => x.id === 'bp_check') || V1_MED_TESTS[0];
  const listFee = hd.diagnosticFeeLocal(s, 'test', item);
  s.insurance.health = true;
  s.insurance.healthSinceIdx = s.year * 12 + s.month; /* bought this month */
  assert.equal(hd.diagnosticFeeLocal(s, 'test', item), listFee,
    'the waiting month discounts no diagnostic either');
  s.insurance.healthSinceIdx -= 2;
  assert.equal(hd.diagnosticFeeLocal(s, 'test', item), Math.max(1, Math.round(listFee * 0.25)),
    'a live private policy leaves a quarter of the diagnostic fee, as with treatment');
  const ft = V1_FERTILITY_TREATMENTS.find(f => f.id === 'ivf_cycle');
  const fq = cls.fertilityQuote(s, ft, 32);
  assert.equal(fq.coverShare, 0.40, 'fertility carries the modelled partial share');
  assert.equal(fq.cost + fq.coverPays, fq.full, 'quote parts add up: you pay plus cover pays is the fee');
  assert.equal(fq.cost, Math.round(fq.full * 0.6));
  s.insurance.health = false; s.insurance.employerHealth = true;
  assert.equal(cls.fertilityQuote(s, ft, 32).coverShare, 0.20,
    'employer cover carries the smaller modelled fertility share');
  assert.equal(hd.diagnosticFeeLocal(s, 'test', item), Math.round(listFee * 0.55),
    'employer cover leaves 55% of a diagnostic, as with a checkup');
}

/* 8. Repair: the claim is credited first; cash gate is own share. */
{
  const { setPropertyInsurance, insuranceClaimFor, fixDamage, normalizeLandlordState } =
    await import('../src/systems/propertyLandlord.js');
  const s = life('usa', 5);
  s.month = 3; s.player.age = 40;
  const p = { id: 'h1', name: 'Home h1', shape: 'apartment', country: 'usa', city: 'Austin',
    areaM2: 120, rooms: 3, finishing: 'standard', nativeValue: 400000,
    valueInPlayerMoney: 400000, valueYear: 2026, conditionPct: 90,
    canLive: true, rentedOut: false, landlord: null, salePending: null };
  s.housing.properties = [p];
  setPropertyInsurance(s, 'h1', 'full');
  econ.settleHouseholdMonth(s);
  const L = normalizeLandlordState(s, p);
  const dmg = { id: 'd1', key: 'plumbing', label: 'Burst pipe / plumbing leak', costLocal: 4800,
    condHit: 5, tenantCaused: false, status: 'open', year: s.year, month: s.month, coverAtDamage: 'full' };
  L.damage.push(dmg);
  const claim = insuranceClaimFor(s, p, dmg);
  assert.ok(claim > 0 && claim < 4800);
  s.money.cash = 4800 - claim; /* own share only, not the whole bill */
  const r = fixDamage(s, 'h1', 'd1', 'full');
  assert.equal(r.ok, true, 'an insured owner holding only their own share can fix it properly');
  assert.equal(s.money.cash, 0, 'cash moved by exactly the own share, claim credited first');
  assert.equal(r.msg,
    `Fixed properly for ${formatMoney(4800, 'usa')}. Insurance paid ${formatMoney(claim, 'usa')} of it back, so you paid ${formatMoney(4800 - claim, 'usa')}.`);
}

console.log('Weak20-A insurance: life product with underwriting/waiting/lapse/beneficiary-estate payout, business claim path with excess and cap, disability benefit with country gates, diagnostics/fertility cover shares, and claim-first repair all pass.');
