/* Weak27 slice D: preventive & occupational health.
   Before (measured on weak26 88719ebd): vaccination was one flavour
   event with no programme, era, record or protection; screening was a
   pay-per-test menu nobody was invited to; a job never touched the
   body and no workers' compensation existed; rehab was flavour physio;
   dental/hearing ageing did not exist; long-term care was fully
   self-paid in every country with no state share and no LTC policy.
   All figures modelled and labelled. Quote = charge throughout. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const ph = await import('../src/systems/preventiveHealth.js');
const { tickOldAgeCareMonthly } = await import('../src/systems/completeLifeSystems.js');
const { assignStage } = await import('../src/systems/mortalityModel.js');
const views = await import('../src/ui/views.js');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

const mk = (country, age, year, opts = {}) => {
  const S = createNewLifeState({ country, birthYear: year - age, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = opts.month ?? 6; S.country = country;
  S.money.cash = opts.cash ?? 5000000; S.player.gender = opts.gender ?? 'f'; S.pacing = 'monthly';
  if (opts.job) { S.career.employed = true; S.career.job = opts.job; }
  return S;
};
const cond = (id, label, extra = {}) => ({ id, label, chronic: true, managed: false, annualHealthHit: 3, annualHappinessHit: 3, deathRiskPerYear: 0, ...extra });

/* 1. Vaccination programme by era, country and age; quote = charge. */
{
  const gbr65 = mk('gbr', 65, 2025);
  assert.equal(ph.vaccineQuote(gbr65, 'influenza').fee, 0, 'a 65-year-old in Britain gets flu vaccine free on the programme (modelled)');
  assert.equal(ph.vaccineQuote(gbr65, 'influenza').words,
    'Influenza (flu) vaccine: free, on the public programme for your age or work (modelled).',
    'the free programme sentence is whole');
  const egy65 = mk('egy', 65, 2025);
  const q = ph.vaccineQuote(egy65, 'influenza');
  assert.ok(q.fee > 0, 'the same vaccine is part-paid in Egypt, not free (modelled public share)');
  const before = egy65.money.cash;
  assert.equal(ph.getVaccination(egy65, 'influenza').ok, true, 'the Egyptian flu vaccine is given');
  assert.equal(before - egy65.money.cash, q.fee, 'the charge is the quote, to the unit');
  assert.equal(ph.getVaccination(egy65, 'influenza').msg,
    `Your influenza (flu) vaccine is up to date until June 2026 (modelled interval).`,
    'a second flu shot in the same season is refused whole');
  /* Era: no HPV or shingles vaccine in 1970, anywhere. */
  const old = mk('gbr', 24, 1970);
  assert.equal(ph.vaccineQuote(old, 'hpv').lock,
    'Not in 1970: the hpv vaccine course reaches ordinary clinics here from 2006 (modelled).',
    'the 1970 HPV refusal names the era whole');
  assert.equal(ph.vaccineQuote(mk('gbr', 65, 1970), 'shingles').lock,
    'Not in 1970: the shingles vaccine reaches ordinary clinics here from 2006 (modelled).',
    'the 1970 shingles refusal names the era whole');
  /* Age gates and one-off courses. */
  assert.equal(ph.vaccineQuote(mk('gbr', 65, 2025), 'hpv').lock,
    'The hpv vaccine course is offered to age 26 here, you are 65 (modelled).',
    'HPV at 65 is refused whole');
  const young = mk('egy', 24, 2025);
  assert.equal(ph.getVaccination(young, 'hpv').ok, true, 'a 24-year-old in Egypt can buy the HPV course privately (modelled)');
  assert.match(ph.vaccineQuote(young, 'hpv').lock, /already had the hpv vaccine course/,
    'the HPV course is not sold twice');
  assert.equal(ph.preventionOnsetFactor(young, 'cervical_cancer'), 0.3,
    'HPV vaccination cuts cervical-cancer onset weight to a modelled 0.3');
  /* Healthcare work puts hepatitis B on the programme. */
  const nurse = mk('egy', 30, 2025, { job: { employer: 'Cairo Hospital', title: 'Staff Nurse', track: 'nursing', monthlyGross: 9000 } });
  const shop = mk('egy', 30, 2025, { job: { employer: 'Shop', title: 'Shop Assistant', track: 'retail', monthlyGross: 6000 } });
  assert.ok(ph.vaccineQuote(nurse, 'hepatitis_b').fee < ph.vaccineQuote(shop, 'hepatitis_b').fee,
    'a nurse pays less for hepatitis B vaccine than a shop assistant (modelled occupational programme)');
  ph.getVaccination(nurse, 'hepatitis_b');
  assert.equal(ph.preventionOnsetFactor(nurse, 'hepatitis_b'), 0.15,
    'hepatitis B vaccination cuts onset weight to a modelled 0.15');
  /* A minor is never billed for preventive care. */
  assert.equal(ph.getVaccination(mk('gbr', 15, 2025), 'tetanus').msg,
    'Your parents handle preventive care while you are under 18.',
    'a minor is refused whole, parents handle it');
}

/* 2. Organised screening: invited by age/sex/era, attendance stages
      a cancer earlier, screening alone does not treat. */
{
  const f52 = mk('gbr', 52, 2025);
  assert.equal(ph.screeningQuote(f52, 'breast').fee, 0, 'breast screening is free on the British programme (modelled)');
  assert.equal(ph.attendScreening(f52, 'breast').ok, true, 'she attends');
  assert.match(ph.screeningQuote(f52, 'breast').lock, /next invitation is due in June 2027/,
    'the next invitation is two years out (modelled interval)');
  assert.equal(ph.screeningQuote(mk('gbr', 52, 2025, { gender: 'm' }), 'breast').lock,
    'Breast screening (mammogram) is for women, it does not apply to you.',
    'breast screening refuses a man whole');
  assert.equal(ph.screeningQuote(mk('gbr', 30, 1970), 'breast').lock,
    'Not in 1970: organised breast screening (mammogram) starts here in 1988 (modelled).',
    'no organised mammography in 1970 Britain (modelled)');
  assert.ok(ph.screeningQuote(mk('egy', 52, 2025), 'breast').startYear > ph.screeningQuote(f52, 'breast').startYear,
    'the organised programme reaches a thinner public system later (modelled delay)');
  /* Medicare: an American over 65 is not charged the uninsured price. */
  assert.ok(ph.screeningQuote(mk('usa', 65, 2025), 'breast').fee < ph.screeningQuote(mk('usa', 50, 2025), 'breast').fee,
    'Medicare-age screening costs less than at 50 in the USA (modelled)');
  /* Staging reads attendance: same seed, screened life stages no later
     across many draws, and strictly earlier in aggregate. */
  let screenedEarly = 0, plainEarly = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const a = mk('gbr', 55, 2025, { seed }); ph.attendScreening(a, 'breast');
    const ca = { id: 'breast_cancer' }; assignStage(a, ca);
    const b = mk('gbr', 55, 2025, { seed });
    const cb = { id: 'breast_cancer' }; assignStage(b, cb);
    if (['I', 'II'].includes(ca.stage)) screenedEarly++;
    if (['I', 'II'].includes(cb.stage)) plainEarly++;
  }
  assert.ok(screenedEarly > plainEarly, `screened lives stage earlier (${screenedEarly} vs ${plainEarly} of 60 at stage I-II)`);
  /* Attending with a recorded condition flags it, treats nothing. */
  const sick = mk('gbr', 45, 2025);
  sick.medical.conditions.push(cond('hypertension', 'Hypertension'));
  ph.attendScreening(sick, 'health_check');
  assert.equal(sick.medical.conditions[0].managed, false, 'screening alone does not manage the condition');
  assert.equal(sick.medical.conditions[0].screenDetected, true, 'the condition is flagged as screen-detected');
}

/* 3. Occupational exposure accrues, controls halve it, long exposure
      moves onset, and a recognised condition can be claimed once. */
{
  const job = { employer: 'BuildCo', title: 'Site Labourer', track: 'trades', monthlyGross: 3000 };
  const w = mk('gbr', 45, 2025, { job });
  assert.deepEqual(ph.exposureProfileFor(w).sort(), ['chemical', 'dust', 'lifting', 'noise'],
    'a site labourer carries dust, noise, chemical and lifting exposure');
  ph.tickPreventiveMonthly(w);
  assert.equal(ph.ensurePrevention(w).exposure.dust, 1, 'one month of work records one month of dust');
  ph.tickPreventiveMonthly(w);
  assert.equal(ph.ensurePrevention(w).exposure.dust, 1, 'the same month ticked twice accrues once');
  assert.equal(ph.requestWorkplaceCheck(w).ok, true, 'the employer duty check is granted free');
  w.month = 7; ph.tickPreventiveMonthly(w);
  assert.equal(ph.ensurePrevention(w).exposure.dust, 1.5, 'controls halve the accrual rate (modelled)');
  assert.equal(ph.workplaceCheckQuote(mk('gbr', 30, 1965, { job })).lock,
    'Not in 1965: a legal duty of workplace health surveillance reaches employers here from 1974 (modelled); before that, protection is whatever the boss feels like.',
    'no employer duty in 1965 Britain (modelled)');
  /* Desk work is an exposure too, with its own conditions. */
  const desk = mk('gbr', 45, 2025, { job: { employer: 'Bank', title: 'Accountant', track: 'accounting', monthlyGross: 4000 } });
  assert.deepEqual(ph.exposureProfileFor(desk), ['sedentary'], 'an accountant carries sedentary exposure');
  /* Claim: needs the years, pays the quote, once. */
  const P = ph.ensurePrevention(w);
  P.exposure.dust = 130;
  w.medical.conditions.push(cond('copd', 'COPD', { chronic: false }));
  assert.ok(ph.preventionOnsetFactor(w, 'copd') > 1, 'ten years of dust raises COPD onset weight (modelled)');
  const q = ph.workersCompQuote(w, 'copd');
  assert.equal(q.lock, '', 'the claim is open after ten years of dust');
  const before = w.money.cash;
  assert.equal(ph.claimWorkersComp(w, 'copd').ok, true, 'the claim is paid');
  assert.equal(w.money.cash - before, q.amount, 'the award is the quote, to the unit');
  assert.match(ph.workersCompQuote(w, 'copd').lock, /already claimed/, 'one claim per condition');
  const short = mk('gbr', 45, 2025, { job });
  short.medical.conditions.push(cond('copd', 'COPD', { chronic: false }));
  assert.match(ph.workersCompQuote(short, 'copd').lock, /needs 8 years of recorded/,
    'a claim without the exposure years is refused whole');
}

/* 4. Rehab: a paid course over months; finishing eases the condition,
      an unpaid month ends it. */
{
  const S = mk('egy', 45, 2025, { gender: 'm' });
  S.medical.conditions.push(cond('fracture', 'Bone Fracture'));
  const q = ph.rehabQuote(S, 'fracture');
  assert.ok(q.monthly > 0 && q.total === q.monthly * 3, 'Egyptian fracture rehab is part-paid over three months (modelled)');
  assert.equal(ph.startRehab(S, 'fracture').ok, true, 'the course starts');
  const before = S.money.cash;
  for (let i = 0; i < 3; i++) { S.month++; ph.tickPreventiveMonthly(S); }
  assert.equal(before - S.money.cash, q.total, 'the course charges its quoted total, to the unit');
  assert.equal(S.medical.conditions[0].annualHealthHit, 2, 'finishing rehab eases the yearly weight by one');
  assert.match(ph.rehabQuote(S, 'fracture').lock, /already completed rehabilitation/, 'rehab is not sold twice for one injury');
  const broke = mk('egy', 45, 2025, { gender: 'm', cash: 100000 });
  broke.medical.conditions.push(cond('stroke_recovery', 'Stroke Recovery', { chronic: false }));
  ph.startRehab(broke, 'stroke_recovery');
  broke.money.cash = 0; broke.month++;
  ph.tickPreventiveMonthly(broke);
  assert.equal(ph.ensurePrevention(broke).rehab, null, 'an unpaid rehab month ends the course');
  assert.ok(broke.journal.some(j => /could not be paid, so the course ended unfinished/.test(j.text || j)),
    'the ended course is journalled whole');
}

/* 5. Dental, vision and hearing ageing with priced help. */
{
  const old = mk('gbr', 71, 2026);
  const rows = ph.senseRows(old);
  assert.equal(rows.find(r => r.kind === 'dental').level, 69, 'teeth at 71 start at an age-true 69 (modelled)');
  assert.equal(rows.find(r => r.kind === 'hearing').aidFee, 0, 'a hearing aid is free on the British public share (modelled)');
  assert.ok(ph.senseRows(mk('usa', 71, 2026)).find(r => r.kind === 'hearing').aidFee > 0,
    'the same hearing aid is paid for in the USA (modelled)');
  const S = mk('egy', 68, 2025, { gender: 'm' });
  const P = ph.ensurePrevention(S);
  P.senses.dental = 50;
  const aid = ph.senseRows(S).find(r => r.kind === 'dental');
  const before = S.money.cash;
  assert.equal(ph.buySenseAid(S, 'dental').ok, true, 'the dental course is bought');
  assert.equal(before - S.money.cash, aid.aidFee, 'the dental charge is the quote');
  assert.equal(P.senses.dental, 85, 'the course restores teeth to 85 (modelled)');
  assert.match(ph.buySenseAid(S, 'dental').msg, /treatment course is for teeth under 60/,
    'a second course on good teeth is refused whole');
  assert.equal(ph.buySenseAid(S, 'vision').ok, true, 'glasses are bought');
  assert.equal(S.player.appearance.glasses, true, 'the glasses flag the events read is set');
  /* January ageing, and noise exposure reaching hearing. */
  const noisy = mk('gbr', 60, 2025, { month: 1, gender: 'm' });
  const NP = ph.ensurePrevention(noisy);
  NP.exposure.noise = 240;
  const hearingBefore = NP.senses.hearing;
  ph.tickPreventiveMonthly(noisy); /* first tick: no January ageing on load */
  noisy.year = 2026; ph.tickPreventiveMonthly(noisy);
  assert.equal(NP.senses.hearing, hearingBefore - 3, 'a January at 60 with twenty noise years costs three hearing points (modelled)');
}

/* 6. Long-term-care funding: state share by scheme and means, LTC
      policy bought young, and the monthly charge reads the split. */
{
  const deu = mk('deu', 71, 2026, { gender: 'm' });
  deu.oldAgeCare = { kind: 'care_home', monthly: 2000, priceYear: 2026, sinceYear: 2026, sinceMonth: 6 };
  assert.equal(ph.careSupportQuote(deu).words,
    'Claim Pflegeversicherung (long-term-care insurance): the state pays 45% of the care price (modelled), assessed once and held while this care runs.',
    'the German care-support sentence is whole');
  assert.equal(ph.claimCareSupport(deu).ok, true, 'the assessment is claimed');
  const split = ph.careFundingSplit(deu, 2000);
  assert.deepEqual([split.state, split.policy, split.youPay], [900, 0, 1100], 'the split adds up');
  const before = deu.money.cash;
  tickOldAgeCareMonthly(deu);
  assert.equal(before - deu.money.cash, 1100, 'the monthly charge is the printed you-pay share, not the gross');
  /* Unclaimed care charges the whole quoted price, as before. */
  const plain = mk('deu', 71, 2026, { gender: 'm' });
  plain.oldAgeCare = { kind: 'care_home', monthly: 2000, priceYear: 2026, sinceYear: 2026, sinceMonth: 6 };
  const pb = plain.money.cash;
  tickOldAgeCareMonthly(plain);
  assert.equal(pb - plain.money.cash, 2000, 'unclaimed, uninsured care still charges the whole quote');
  /* Means test: rich America pays its own care, poor America does not. */
  const rich = mk('usa', 71, 2026, { gender: 'm' });
  rich.oldAgeCare = { kind: 'care_home', monthly: 6000, priceYear: 2026 };
  assert.match(ph.careSupportQuote(rich).lock, /above the modelled means limit/, 'Medicaid refuses the rich whole');
  rich.money.cash = 1000;
  assert.equal(ph.careSupportQuote(rich).share, 0.8, 'Medicaid pays 80% under the means limit (modelled)');
  /* Era: no Pflegeversicherung in 1980. */
  const oldDeu = mk('deu', 71, 1980, { gender: 'm' });
  oldDeu.oldAgeCare = { kind: 'care_home', monthly: 900, priceYear: 1980 };
  assert.match(ph.careSupportQuote(oldDeu).lock, /starts here in 1995/, 'the scheme does not exist in 1980 (modelled)');
  /* Policy: sold 40-69, premium charged monthly, lapses on two misses,
     pays half of what the state leaves. */
  assert.match(ph.ltcPolicyQuote(mk('gbr', 35, 2025)).lock, /sold from age 40/, 'no policy at 35 (modelled)');
  assert.match(ph.ltcPolicyQuote(mk('gbr', 72, 2025)).lock, /underwriting closes at 70/, 'no policy at 72 (modelled)');
  const buyer = mk('gbr', 55, 2025, { gender: 'm' });
  const pq = ph.ltcPolicyQuote(buyer);
  assert.equal(ph.buyLtcPolicy(buyer).ok, true, 'the policy is bought at 55');
  const bb = buyer.money.cash;
  buyer.month++; ph.tickPreventiveMonthly(buyer);
  assert.equal(bb - buyer.money.cash, pq.premium, 'the premium charged is the premium quoted');
  buyer.oldAgeCare = { kind: 'home_carer', monthly: 1000, priceYear: 2025 };
  assert.equal(ph.careFundingSplit(buyer, 1000).youPay, 500, 'the policy pays half the care price (modelled)');
  buyer.money.cash = 0;
  buyer.month++; ph.tickPreventiveMonthly(buyer);
  assert.ok(ph.ensurePrevention(buyer).ltcPolicy, 'one missed premium does not lapse the policy');
  buyer.month++; ph.tickPreventiveMonthly(buyer);
  assert.equal(ph.ensurePrevention(buyer).ltcPolicy, null, 'two missed premiums lapse it');
}

/* 7. Invitations journal once per cycle; the card is on the Medical
      tab with priced buttons; a minor sees no card. */
{
  const S = mk('gbr', 52, 2025);
  ph.tickPreventiveMonthly(S);
  const invites = S.journal.filter(j => /Invitation: breast screening/.test(j.text || ''));
  assert.equal(invites.length, 1, 'the breast-screening invitation is journalled once');
  S.month++; ph.tickPreventiveMonthly(S);
  assert.equal(S.journal.filter(j => /Invitation: breast screening/.test(j.text || '')).length, 1,
    'the same invitation is not re-journalled next month');
  const html = views.renderMedicalAndSurgeriesSubtabHtml(S);
  const text = strip(html);
  assert.ok(text.includes('Prevention, work and senses'), 'the card is on the Medical tab');
  assert.ok(text.includes('Screening invitations'), 'screening invitations are printed');
  assert.ok(text.includes('Teeth, eyes and hearing'), 'senses are printed');
  assert.ok(text.includes('Paying for long-term care'), 'care funding is printed');
  assert.ok((html.match(/data-action="preventive"/g) || []).length >= 8, 'the card carries priced preventive buttons');
  assert.ok(!strip(views.renderMedicalAndSurgeriesSubtabHtml(mk('gbr', 15, 2025))).includes('Prevention, work and senses'),
    'a minor sees no preventive card');
  /* Every button price on the card is a quote the engine will charge. */
  const egy = mk('egy', 65, 2025);
  const flu = ph.vaccineQuote(egy, 'influenza');
  assert.ok(strip(views.renderMedicalAndSurgeriesSubtabHtml(egy)).includes(`Influenza (flu) vaccine · ${flu.fee.toLocaleString('en-GB')} EGP`),
    'the card prints the flu fee the engine charges');
}

console.log('weak27-d preventive/occupational health: all assertions passed');
