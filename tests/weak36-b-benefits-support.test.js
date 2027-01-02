/* Weak36 slice B: benefits and support depth.
   Before (measured on weak35 85d8a362, grep-verified):
   "carer allowance", "pension credit", "housing benefit",
   "free school meals", "blue badge", "bereavement benefit" and
   "council tax reduction" in zero files under src/; child
   benefit, disability benefit, unemployment pay, the state
   pension, the care means test and local-tax banding stood with
   no means-tested support layer under them. All figures added
   are modelled and labelled so. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState, createPerson } =
  await import('../src/core/schema.js');
const ben = await import('../src/systems/benefitsSupport.js');
const data = await import('../src/data/benefitsSupportData.js');
const { settleHouseholdMonth } = await import('../src/systems/economyEngine.js');
const { COUNTRY_IDS } = await import('../src/data/countries.js');

const mk = (country, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: 1960, seed: 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = opts.age ?? 40; S.year = opts.year ?? 2025; S.month = opts.month ?? 6;
  S.country = country;
  S.money.cash = opts.cash ?? 2000; S.money.savings = 0; S.pacing = 'monthly';
  S.legal.citizenships = opts.citizenships ?? [country];
  S.career.employed = !!opts.wage;
  S.career.job = opts.wage
    ? { employer: 'Test Co', monthlyGross: opts.wage, monthsAtFirm: 24 } : null;
  S.career.retired = !!opts.retired;
  S.career.monthlyPension = opts.pension ?? 0;
  S.housing.mode = opts.rent ? 'rent' : 'parents';
  S.housing.monthlyRent = opts.rent ?? 0;
  return S;
};
const addPerson = (S, role, age, health, name) => {
  const p = createPerson(S, { gender: 'f', age, role,
    nationality: S.country, residenceCountry: S.country });
  p.firstName = name; p.familyName = 'Test'; p.fullName = `${name} Test`;
  p.vitals = { ...(p.vitals || {}), health };
  p.career = { monthlyIncomeNative: 0, savingsLocal: 0 };
  S.people[p.id] = p;
  return p;
};
const journalHas = (S, text) => (S.journal || []).some(j => j.text === text);
const advance = (S, months = 1) => {
  for (let i = 0; i < months; i++) {
    S.month++; if (S.month > 12) { S.month = 1; S.year++; }
  }
};

/* 1. The modelled table covers all 18 countries, honestly varied. */
{
  assert.deepEqual(Object.keys(data.BENEFIT_RULES).sort(), [...COUNTRY_IDS].sort(),
    'benefits table covers the 18 countries and no others');
  assert.equal(data.BENEFIT_RULES.gbr.carer.from, 1976, 'UK carer allowance era');
  assert.equal(data.BENEFIT_RULES.gbr.housing.from, 1983, 'UK housing benefit era');
  assert.equal(data.BENEFIT_RULES.usa.carer.from, 0, 'no federal carer allowance modelled');
  assert.equal(data.BENEFIT_RULES.usa.mobility.usd, 0, 'no US mobility payment modelled');
  assert.equal(data.BENEFIT_RULES.usa.mobility.badge, true, 'US parking placard stands');
  assert.equal(data.BENEFIT_RULES.sau.citizenOnly, true);
  assert.equal(data.BENEFIT_RULES.uae.citizenOnly, true);
  assert.equal(data.BENEFIT_RULES.egy.shape, 'thin');
  assert.equal(data.BENEFIT_RULES.egy.housing.from, 0, 'Egypt housing scheme honestly absent');
  for (const k of COUNTRY_IDS) {
    assert.ok(data.BENEFIT_RULES[k].note.length > 60, `${k}: system shape named`);
    for (const scheme of data.BENEFIT_SCHEMES)
      assert.ok(data.BENEFIT_RULES[k][scheme], `${k} ${scheme}: row stands`);
  }
}

/* 2. Honest locks: thin Egypt, Gulf expat, era, missing record. */
{
  const egy = mk('egy', { wage: 6000, rent: 3000, cash: 5000 });
  assert.equal(ben.benefitQuote(egy, 'housing').line,
    'There is no housing-cost support modelled in Egypt (modelled). Egypt has a thin modelled safety net: a small social pension and school-meal help for the poorest, and no carer, housing or in-work scheme of the kind modelled elsewhere. Family carries most of the weight here, and the game says so plainly. Nothing is charged.');
  const expat = mk('uae', { wage: 8000, rent: 4000, cash: 5000, citizenships: ['egy'] });
  assert.equal(ben.benefitQuote(expat, 'housing').line,
    'Housing-cost support in the United Arab Emirates is a citizen scheme in this game (modelled). As an expatriate you do not receive it; end-of-service money is the expatriate road, not a benefit. Nothing is charged.');
  const citizen = mk('uae', { wage: 3000, rent: 2500, cash: 3000 });
  assert.equal(ben.benefitQuote(citizen, 'housing').ok, true,
    'the same scheme stands for a citizen');
  const era = mk('gbr', { wage: 100, rent: 80, cash: 500, year: 1970 });
  assert.equal(ben.benefitQuote(era, 'housing').line,
    'Not in 1970: housing-cost support reaches ordinary people in the United Kingdom from 1983 (modelled). Before that, this support does not stand here. Nothing is charged.');
  assert.equal(ben.benefitQuote(era, 'carer').line,
    'Not in 1970: carer allowance reaches ordinary people in the United Kingdom from 1976 (modelled). Before that, this support does not stand here. Nothing is charged.');
  const S = mk('gbr', { wage: 1200, cash: 3000 });
  assert.equal(ben.benefitQuote(S, 'carer').line,
    'Carer allowance pays a person who cares for a named relative who needs care (modelled). No spouse, parent, sibling or child living here with recorded poor health or a severe condition is on your record, so there is nobody named to care for.');
  assert.equal(ben.benefitQuote(S, 'pensionTopUp').line,
    'Pension-age top-up opens at pension age, 66 here (modelled), beside the state pension. You are 40, so it does not stand yet.');
  assert.equal(ben.benefitQuote(S, 'housing').line,
    'Housing-cost support helps with rent you actually pay (modelled). No monthly rent stands on your record — you own, live with family, or live rent-free — so there is no rent to support.');
  assert.equal(ben.benefitQuote(mk('gbr', { cash: 1000 }), 'inWork').ok, false,
    'in-work top-up needs recorded work');
  assert.equal(ben.benefitQuote(S, 'schoolMeals').ok, false, 'no school-age child');
  assert.equal(ben.benefitQuote(S, 'mobility').ok, false, 'no recorded need');
  assert.equal(ben.benefitQuote(S, 'bereavement').ok, false, 'no spouse death');
  assert.equal(ben.benefitQuote(S, 'localTaxReduction').ok, false, 'no banded bill');
}

/* 3. Housing and in-work: exact taper arithmetic, schemes taper
      against each other, claim wait, quote = settlement. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  const hq = ben.benefitQuote(S, 'housing');
  /* Eligible rent min(900, cap 890) = 890; taper 65% of
     (1,200 - 410) = 514 (rounded); 890 - 514 = 376. */
  assert.equal(hq.cap, 890);
  assert.equal(hq.taperCut, 514);
  assert.equal(hq.monthly, 376);
  assert.equal(hq.line,
    'Housing-cost support (modelled): your rent is 900 GBP a month, capped at the local rent cap of 890 GBP, so 890 GBP is eligible, less a taper cut of 514 GBP on assessed income of 1,200 GBP a month above the 410 GBP disregard, and support pays 376 GBP a month toward it. It never pays more than the rent, and it stops when the tenancy ends or you move abroad.');
  const iq = ben.benefitQuote(S, 'inWork');
  /* Base 550; taper 45% of (1,200 - 480) = 324; 550 - 324 = 226. */
  assert.equal(iq.monthly, 226);
  assert.equal(ben.claimBenefit(S, 'housing').msg,
    'Housing-cost support claimed (modelled): decision due July 2025, then 376 GBP a month at the current quote.');
  /* Claimed housing counts as income for the in-work taper:
     assessed 1,200 + 376 = 1,576; cut 45% of (1,576 - 480) = 493;
     550 - 493 = 57. Support tapers against itself, never stacks. */
  assert.equal(ben.benefitQuote(S, 'inWork').monthly, 57);
  assert.equal(ben.claimBenefit(S, 'inWork').msg,
    'In-work top-up claimed (modelled): decision due July 2025, then 57 GBP a month at the current quote.');
  assert.equal(ben.claimBenefit(S, 'housing').ok, false, 'one claim at a time');
  /* Claim wait: June settlement pays nothing. */
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  advance(S);
  const july = ben.settleBenefitsSupportMonth(S, {});
  assert.deepEqual(july.lines, [
    { label: 'Housing-cost support (modelled)', amount: 376 },
    { label: 'In-work top-up (modelled)', amount: 57 },
  ], 'settled exactly at the quoted figures');
  assert.equal(july.total, 433);
  assert.ok(journalHas(S,
    'Housing-cost support was granted after the modelled claim wait (modelled). Payment runs from this month while the record holds, reviewed in July 2026.'));
  /* Same month twice pays once. */
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, [],
    'no double settlement in one month');
  /* Wage rise tapers both away; six nil months close the claim. */
  S.career.job.monthlyGross = 4000;
  for (let i = 0; i < 6; i++) {
    advance(S);
    assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  }
  assert.equal(S.benefitsSupport.claims.housing, undefined,
    'nil award closes after six months');
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'Housing-cost support ended: the taper took it to nothing for six months running')));
}

/* 4. Settlement integration: the household month pays the lines. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  ben.claimBenefit(S, 'housing');
  advance(S);
  settleHouseholdMonth(S);
  const line = S.money.lastMonthSummary.incomeParts
    .find(p => p.label === 'Housing-cost support (modelled)');
  assert.equal(line.amount, 376, 'household settlement pays the quoted figure');
}

/* 5. Pension-age top-up: guarantee floor less pension, exact. */
{
  const S = mk('gbr', { age: 70, retired: true, pension: 700, cash: 5000 });
  const q = ben.benefitQuote(S, 'pensionTopUp');
  assert.equal(q.base, 995);
  assert.equal(q.monthly, 295, '995 floor less 700 pension');
  assert.equal(q.line,
    'Pension-age top-up (modelled): a guaranteed floor of 995 GBP a month at pension age, less a taper cut of 700 GBP on assessed income of 700 GBP a month above the 0 GBP disregard, so 295 GBP a month beside your pension of 700 GBP. It is reviewed on the modelled cycle and stops if you move abroad.');
  ben.claimBenefit(S, 'pensionTopUp');
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines,
    [{ label: 'Pension-age top-up (modelled)', amount: 295 }]);
  /* Egypt's thin top-up, said plainly by its size. */
  const egy = mk('egy', { age: 65, retired: true, pension: 400, cash: 3000 });
  const eq = ben.benefitQuote(egy, 'pensionTopUp');
  assert.equal(eq.base, 750);
  assert.equal(eq.monthly, 350, '750 floor less 400 pension');
}

/* 6. Carer allowance: named relative, hours, earnings-limit taper,
      no pay beside unemployment, stops at the relative's death. */
{
  const S = mk('gbr', { wage: 800, cash: 2000 });
  const mum = addPerson(S, 'mother', 78, 30, 'Mum');
  S.relations.motherId = mum.id;
  const q = ben.benefitQuote(S, 'carer');
  /* Base 315; earnings limit 480; excess 320, half is 160;
     315 - 160 = 155. */
  assert.equal(q.monthly, 155);
  assert.equal(q.line,
    'Carer allowance (modelled): you care for Mum Test, modelled at 35 hours a week on their recorded health. It pays 315 GBP a month; earnings above the 480 GBP a month limit cut it by half the excess, which is 160 GBP at your recorded earnings of 800 GBP, so 155 GBP a month. It does not pay in a month unemployment pay or sick leave paid, and it stops if Mum Test dies, moves away or recovers.');
  ben.claimBenefit(S, 'carer');
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines,
    [{ label: 'Carer allowance for caring for Mum Test (modelled)', amount: 155 }]);
  /* Unemployment month: no double pay. */
  advance(S);
  S.career.employed = false; S.career.job = null;
  assert.deepEqual(
    ben.settleBenefitsSupportMonth(S, { unemploymentPaid: 600 }).lines, []);
  assert.ok(journalHas(S,
    'Carer allowance did not pay this month: unemployment pay paid, and the two never pay together (modelled). The claim stands.'));
  /* Relative dies: claim ends, named. */
  advance(S);
  mum.alive = false;
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  assert.equal(S.benefitsSupport.claims.carer, undefined);
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'Carer allowance ended: Carer allowance pays a person who cares for a named relative')));
  /* Hours gate: a healthier relative is under the line. */
  const S2 = mk('gbr', { wage: 0, cash: 1000 });
  const dad = addPerson(S2, 'father', 82, 60, 'Dad');
  S2.relations.fatherId = dad.id;
  assert.equal(ben.benefitQuote(S2, 'carer').line,
    'Carer allowance here asks at least 35 hours of care a week (modelled). Caring for Dad Test is modelled at 20 hours a week on their recorded health, so it does not reach the line yet.');
}

/* 7. Free school meals: per child, tapered, beside child benefit. */
{
  const S = mk('gbr', { wage: 1000, cash: 2000 });
  for (const age of [7, 10]) {
    const c = addPerson(S, 'child', age, 90, `Kid${age}`);
    S.relations.childIds.push(c.id);
  }
  const q = ben.benefitQuote(S, 'schoolMeals');
  /* 82 a child, 164 for two; taper 35% of (1,000 - 685) = 110;
     164 - 110 = 54. */
  assert.equal(q.perChild, 82);
  assert.equal(q.monthly, 54);
  assert.equal(q.line,
    'Free school meals and school-cost help (modelled): 82 GBP a month for each of 2 school-age children living with you here, less a taper cut of 110 GBP on assessed income of 1,000 GBP a month above the 685 GBP disregard, so 54 GBP a month. It is beside child benefit, not instead of it, and it stops as each child passes 16.');
  ben.claimBenefit(S, 'schoolMeals');
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines,
    [{ label: 'Free school meals and school-cost help for 2 school-age children (modelled)',
      amount: 54 }]);
}

/* 8. Mobility payment and blue-badge parking concession. */
{
  const S = mk('gbr', { wage: 1500, cash: 2000 });
  S.medical.conditions = [{ id: 'arthritis', label: 'Arthritis',
    severity: 'severe', sinceYear: 2020 }];
  S.player.vitals.health = 55;
  S.housing.settlement = 'city_centre';
  S.cars = [{ id: 'car1', country: 'gbr' }];
  const q = ben.benefitQuote(S, 'mobility');
  assert.equal(q.monthly, 290);
  assert.equal(q.parkingRebate, 144);
  assert.equal(q.line,
    'Mobility extra-costs payment and parking badge (modelled): your record shows a severe condition on your medical record (arthritis). It pays 290 GBP a month for extra costs, so 290 GBP a month, beside any disability benefit, because that replaces income and this meets costs. A parking badge stands with it: the monthly parking charge on your first car here, 144 GBP at the current quote, is rebated whole while the badge stands, never more than the charge. It is reviewed on the modelled cycle and stops if the need ends or you move abroad.');
  ben.claimBenefit(S, 'mobility');
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, [
    { label: 'Mobility extra-costs payment and parking badge (modelled)', amount: 290 },
    { label: 'Parking badge concession: parking charge rebated (modelled)', amount: 144 },
  ], 'payment plus badge rebate capped at the parking charge');
  /* USA: badge alone, no payment invented. */
  const usa = mk('usa', { wage: 2000, cash: 2000 });
  usa.medical.conditions = [{ id: 'arthritis', label: 'Arthritis',
    severity: 'severe', sinceYear: 2020 }];
  usa.housing.settlement = 'city_centre';
  usa.cars = [{ id: 'car1', country: 'usa' }];
  const uq = ben.benefitQuote(usa, 'mobility');
  assert.equal(uq.monthly, 0);
  assert.equal(uq.badge, true);
  assert.ok(uq.line.includes(
    'No mobility extra-costs payment is modelled here, so this claim is for the parking badge alone.'));
  assert.equal(ben.claimBenefit(usa, 'mobility').ok, true, 'badge-only claim stands');
  advance(usa, 2);
  const lines = ben.settleBenefitsSupportMonth(usa, {}).lines;
  assert.equal(lines.length, 1);
  assert.equal(lines[0].label,
    'Parking badge concession: parking charge rebated (modelled)');
  assert.ok(lines[0].amount > 0);
}

/* 9. Bereavement: lump plus months, once only, remarriage stops. */
{
  const S = mk('gbr', { wage: 1800, cash: 3000 });
  const wife = addPerson(S, 'spouse', 38, 0, 'Maya');
  wife.alive = false; wife.deathYear = 2025; wife.deathMonth = 4;
  S.relations.spouseIds = [wife.id];
  const kid = addPerson(S, 'child', 9, 90, 'Kid');
  S.relations.childIds.push(kid.id);
  const q = ben.benefitQuote(S, 'bereavement');
  assert.equal(q.lump, 2880);
  assert.equal(q.monthly, 400);
  assert.equal(q.monthsTotal, 18);
  assert.equal(q.line,
    'Bereavement payment (modelled): Maya Test died 2 months ago. It pays a lump sum of 2,880 GBP with the first payment, then 400 GBP a month for 18 months, the longer and higher rate because 1 dependent child lives with you. It is claimed once for Maya Test, it stops if you remarry, and the months do not run past 18 months however long the grief lasts.');
  ben.claimBenefit(S, 'bereavement');
  advance(S);
  const first = ben.settleBenefitsSupportMonth(S, {});
  assert.equal(first.lines[0].amount, 2880, 'lump with first payment');
  assert.equal(first.lines[1].amount, 400);
  assert.equal(first.total, 3280);
  advance(S);
  const second = ben.settleBenefitsSupportMonth(S, {});
  assert.deepEqual(second.lines.map(l => l.amount), [400],
    'lump pays once, months carry on');
  /* Remarriage stops it. */
  const newWife = addPerson(S, 'spouse', 36, 90, 'New');
  S.relations.spouseIds.push(newWife.id);
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  assert.equal(S.benefitsSupport.claims.bereavement, undefined);
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'Bereavement payment ended: you remarried')));
  /* Once for that person: no second claim. */
  S.relations.spouseIds = [wife.id];
  assert.equal(ben.benefitQuote(S, 'bereavement').ok, false);
}

/* 10. Local-tax reduction beside weak33 banding: rebate only,
       capped at the bill, never a second charge. */
{
  const S = mk('gbr', { wage: 900, cash: 2000 });
  S.housing.mode = 'own';
  S.housing.properties = [{ id: 'home1', name: 'Test House', country: 'gbr',
    nativeValue: 200000, valueInPlayerMoney: 200000, ownerOccupied: true }];
  S.housing.currentHomeId = 'home1';
  const bill = ben.localTaxBill(S);
  assert.equal(bill.monthly, 83, 'banded bill from the civicLocal owner');
  const q = ben.benefitQuote(S, 'localTaxReduction');
  /* Up to 100% of 83; taper 15% of (900 - 615) = 43; 83 - 43 = 40. */
  assert.equal(q.monthly, 40);
  assert.ok(q.monthly <= bill.monthly, 'reduction never exceeds the bill');
  assert.equal(q.line,
    'Local-tax reduction (modelled): your banded council tax bill on Test House is 83 GBP a month after any discount already claimed. Reduction takes up to 100% of it, less a taper cut of 43 GBP on assessed income of 900 GBP a month above the 615 GBP disregard, so 40 GBP a month comes back as a rebate beside the bill, never more than the bill itself, and the bill is never charged twice.');
  ben.claimBenefit(S, 'localTaxReduction');
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines,
    [{ label: 'Local-tax reduction rebate on Test House (modelled)', amount: 40 }]);
}

/* 11. Capital, tariff and the gift lookback: hiding capital fails. */
{
  const S = mk('gbr', { wage: 0, rent: 900, cash: 14000 });
  const cap = ben.benefitCapital(S);
  assert.equal(cap.upper, 16460);
  assert.equal(cap.lower, 6860);
  /* Tariff 1% of (14,000 - 6,860) = 71 a month. */
  assert.equal(cap.tariffMonthly, 71);
  const q = ben.benefitQuote(S, 'housing');
  assert.equal(q.monthly, 819, '890 eligible less 71 tariff, no income');
  /* Gift inside the lookback still counts. */
  S.money.cash = 2000;
  S.money.giftsGiven = [{ personId: 'x', amount: 20000, year: 2024, month: 6, country: 'gbr' }];
  assert.equal(ben.benefitCapital(S).capital, 22000);
  assert.equal(ben.benefitQuote(S, 'housing').line,
    'Housing-cost support is means-tested (modelled): your counted capital is 22,000 GBP, at or above the limit of 16,460 GBP, so it pays 0 GBP. Cash, savings, investments and a second property count; your main home does not; 20,000 GBP you gave away inside the last 5 years still counts as your capital, so giving money away to pass the test does not work.');
  /* Gift outside the lookback does not count. */
  S.money.giftsGiven = [{ personId: 'x', amount: 20000, year: 2019, month: 6, country: 'gbr' }];
  assert.equal(ben.benefitCapital(S).capital, 2000);
}

/* 12. Fraud bound: a gift after claiming ends the claim, raises a
       capped overpayment, bars new claims, recovery is bounded. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  ben.claimBenefit(S, 'housing');
  advance(S); ben.settleBenefitsSupportMonth(S, {});
  advance(S); ben.settleBenefitsSupportMonth(S, {});
  assert.equal(S.benefitsSupport.claims.housing.paidTotal, 752);
  /* Give capital away while claiming. */
  S.money.giftsGiven = [{ personId: 'x', amount: 5000, year: S.year, month: S.month, country: 'gbr' }];
  advance(S);
  ben.settleBenefitsSupportMonth(S, {});
  assert.equal(S.benefitsSupport.claims.housing, undefined, 'claim ended');
  /* Overpayment capped at three months: min(5,000, 752, 376x3) = 752. */
  assert.equal(S.benefitsSupport.overpayment.balance, 752);
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'An overpayment of 752 GBP stands against your benefits')));
  assert.equal(ben.claimBenefit(S, 'inWork').ok, false, 'new claims barred');
  assert.ok(ben.benefitQuote(S, 'inWork').line.includes(
    'New benefit claims are barred until'));
  /* Recovery comes only from later benefit, a bounded share. */
  advance(S, 7);
  assert.equal(ben.claimBenefit(S, 'housing').ok, true, 'bar runs out');
  advance(S);
  const lines = ben.settleBenefitsSupportMonth(S, {}).lines;
  const recovery = lines.find(l => l.label === 'Benefit overpayment recovery (modelled)');
  assert.ok(recovery && recovery.amount < 0);
  assert.ok(-recovery.amount <= Math.round(376 * 0.25),
    'recovery bounded at a quarter of the payment');
  assert.ok(S.benefitsSupport.overpayment.balance < 752);
}

/* 13. Review recertification and income-rise overpayment. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  ben.claimBenefit(S, 'housing');
  advance(S); ben.settleBenefitsSupportMonth(S, {});
  /* Jump to the review month with higher income. */
  S.career.job.monthlyGross = 1600;
  advance(S, 12);
  const lines = ben.settleBenefitsSupportMonth(S, {}).lines;
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'Housing-cost support was reviewed and recertified (modelled)')));
  assert.ok(S.benefitsSupport.overpayment?.balance > 0,
    'income rise at review raises a bounded overpayment');
  assert.ok(S.benefitsSupport.overpayment.balance <= 376 * 3,
    'overpayment capped at three months');
  assert.ok(lines.length >= 1);
}

/* 14. Stops on moving abroad and at death; claim loop prints nothing. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  ben.claimBenefit(S, 'housing');
  advance(S); ben.settleBenefitsSupportMonth(S, {});
  S.country = 'fra';
  advance(S);
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  assert.equal(S.benefitsSupport.claims.housing, undefined);
  assert.ok((S.journal || []).some(j => j.text.startsWith(
    'Housing-cost support ended: you moved to France')));
  const D = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  ben.claimBenefit(D, 'housing');
  D.gameOver = true;
  advance(D);
  assert.deepEqual(ben.settleBenefitsSupportMonth(D, {}).lines, []);
  assert.equal(D.benefitsSupport.claims.housing, undefined, 'stops at death');
  /* Claim, stop, reclaim inside the wait: no money ever lands. */
  const L = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  for (let i = 0; i < 5; i++) {
    assert.equal(ben.claimBenefit(L, 'housing').ok, true);
    assert.equal(ben.stopBenefit(L, 'housing').ok, true);
  }
  assert.deepEqual(ben.settleBenefitsSupportMonth(L, {}).lines, []);
  assert.equal(L.money.cash, 3000, 'claim loop prints no money');
}

/* 15. Old saves, panel, singular counts. */
{
  const S = mk('gbr', { wage: 1200, rent: 900, cash: 3000 });
  delete S.benefitsSupport;
  ensureExtendedState(S);
  assert.deepEqual(S.benefitsSupport.claims, {}, 'old save invents no claim');
  const cash0 = S.money.cash;
  assert.deepEqual(ben.settleBenefitsSupportMonth(S, {}).lines, []);
  assert.equal(S.money.cash, cash0, 'nothing claimed, nothing paid');
  S.benefitsSupport = { claims: { housing: 'junk', bogus: { country: 'gbr', status: 'active' } },
    overpayment: { balance: -5 } };
  ensureExtendedState(S);
  assert.deepEqual(S.benefitsSupport.claims, {}, 'junk claims load as none');
  assert.equal(S.benefitsSupport.overpayment, null);
  const html = ben.renderBenefitsHtml(mk('gbr', { wage: 1200, rent: 900, cash: 3000 }),
    s => String(s));
  assert.ok(html.includes('Benefits and support'));
  assert.ok(html.includes('data-action="benefits"'));
  assert.ok(html.includes('data-panel="fin-benefits"'));
  assert.ok(!/\b1 months\b|\b1 childs\b|\b1 children\b/.test(html),
    'singular counts stand');
  assert.equal(ben.renderBenefitsHtml(mk('gbr', { age: 15 }), s => String(s)), '',
    'no panel for a minor');
  const egyHtml = ben.renderBenefitsHtml(mk('egy', { wage: 6000, cash: 3000 }),
    s => String(s));
  assert.ok(egyHtml.includes('thin modelled safety net'),
    'Egypt thin system named on the panel');
}
console.log('weak36-b benefits-support: all assertions passed');
