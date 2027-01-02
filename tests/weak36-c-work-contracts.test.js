/* Weak36 slice C: work contracts & contractor depth.
   Before (measured on weak35 85d8a362): "agency work", "flexitime",
   "compressed hours", "annualised hours", "IR35", "relocation
   package", "retention bonus", "training bond" and "golden
   handcuffs" in zero files under src/; "zero hours" one comment,
   "job share" a substring, "term-time" a teaching shift line.
   Every job was permanent; part-time was one 45% downshift.
   After: contract types at hire (named on the market card) and
   renegotiation, part-time patterns with exact pro-rata pay /
   holiday / pension, agency conversion fee and fee-free date,
   zero-hours bounded volatility with rolled-up holiday accrual,
   contractor day rate with sole/limited/umbrella modelled tax,
   IR35 inside/outside where real, gaps, no sick/holiday pay;
   signing/retention bonuses, training bond and relocation with
   exact taper clawback; dismissal/redundancy rights differ by
   type. Quote = charge through the one salary settlement plus the
   exact variable-month difference. All figures modelled. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const wc = await import('../src/systems/workContracts.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const ca = await import('../src/systems/careerActions.js');
const wr = await import('../src/systems/workplaceRights.js');
const wp = await import('../src/systems/workPatterns.js');
const views = await import('../src/ui/views.js');
const { COUNTRY_IDS, formatMoney } = await import('../src/data/countries.js');
const { computeMonthlyNetPay, egyptHouseholdFor, isPensionCitizen } =
  await import('../src/data/economy.js');

const mk = (country, opts = {}) => {
  const year = opts.year ?? 2026;
  const S = createNewLifeState({ country, birthYear: year - 35, seed: opts.seed ?? 3, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = opts.month ?? 1; S.player.age = 35; S.country = country;
  S.money.cash = opts.cash ?? 500000;
  S.legal.citizenships = opts.citizenships ?? [country];
  if (opts.home) S.homeCountry = opts.home;
  S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'Acme', track: 'finance', level: 3,
    monthlyGross: 4000, weeklyHours: 40, monthsInRole: 24, monthsAtFirm: 24,
    performance: opts.performance ?? 70 };
  return S;
};
const netOf = (S, g) => Math.round(computeMonthlyNetPay(g, S.country, S.year,
  isPensionCitizen(S), egyptHouseholdFor(S)).net);
const journalHas = (S, text) => assert.ok((S.journal || []).some(j => j.text === text),
  `journal holds the whole sentence: ${text}`);

/* 1. Table covers all 18, honestly varied. */
{
  assert.equal(Object.keys(wc.WORK_CONTRACT_RULES).length, 18);
  assert.deepEqual([...COUNTRY_IDS].sort(),
    Object.keys(wc.WORK_CONTRACT_RULES).sort());
  assert.equal(wc.WORK_CONTRACT_RULES.gbr.ir35, true);
  assert.equal(COUNTRY_IDS.filter(c => wc.WORK_CONTRACT_RULES[c].ir35).length, 1,
    'IR35 is claimed only where it is real');
  assert.equal(wc.WORK_CONTRACT_RULES.fra.zero, 'closed');
  assert.equal(wc.WORK_CONTRACT_RULES.sau.zero, 'closed');
  assert.equal(wc.WORK_CONTRACT_RULES.gbr.equalMonths, 3, 'UK agency equal treatment at 12 weeks, modelled as 3 months');
  assert.equal(wc.WORK_CONTRACT_RULES.deu.equalMonths, 9);
  assert.ok(wc.contractOfferLine(mk('gbr')).includes(
    'Contract shapes here: permanent, fixed-term, agency/temp, zero-hours, contractor day rate, plus job-share, term-time, compressed and flexitime patterns on a permanent contract.'));
  assert.ok(!wc.contractOfferLine(mk('fra')).includes('zero-hours'),
    'France is not offered a shape that is closed there');
}

/* 2. Exact net-pay examples per contract type (GBR, 4,000 gross). */
{
  const S = mk('gbr');
  const fixed = wc.contractQuote(S, 'fixed_term');
  assert.equal(fixed.gross, 4160); assert.equal(fixed.net, 3205);
  assert.equal(fixed.net, netOf(S, 4160), 'fixed-term net is the payslip net of its gross');
  const agency = wc.contractQuote(S, 'agency');
  assert.equal(agency.gross, 3680); assert.equal(agency.net, 2859);
  assert.equal(agency.convFee, 7200);
  assert.ok(agency.line.includes(
    'After 3 months on assignment, equal treatment with direct hires steps pay up to 4,000 GBP gross a month (modelled).'));
  assert.ok(agency.line.includes(
    'Going permanent with Acme before 6 months costs the hirer a conversion fee of 7,200 GBP (15% of a year\'s pay, modelled), so they will refuse; after 6 months conversion is fee-free.'));
  const zero = wc.contractQuote(S, 'zero_hours');
  assert.equal(zero.gross, 3300); assert.equal(zero.net, 2872);
  assert.equal(zero.lowGross, 1760); assert.equal(zero.highGross, 4840);
  assert.ok(zero.line.includes(
    'Holiday accrues at 12.07% of pay and is paid rolled-up each month: on a typical month that is 398 GBP on top, so 2,872 GBP net in all (modelled).'));
  for (const [pattern, gross, net, hours, hol] of [
    ['job_share', 2000, 1650, 20, 14],
    ['term_time', 3000, 2370, 30, 21],
    ['compressed', 4000, 3090, 40, 28],
    ['flexitime', 4000, 3090, 40, 28],
    ['annualised', 4000, 3090, 40, 28],
  ]) {
    const q = wc.contractQuote(S, 'permanent', { pattern });
    assert.equal(q.gross, gross, pattern); assert.equal(q.net, net, pattern);
    assert.equal(q.hours, hours, pattern); assert.equal(q.holidayDays, hol, pattern);
    assert.equal(q.net, netOf(S, gross), `${pattern} net is exact payslip net`);
  }
  const share = wc.contractQuote(S, 'permanent', { pattern: 'job_share' });
  assert.ok(share.line.includes(
    'Pay is exactly pro-rata: 2,000 GBP gross a month (50% of 4,000 GBP), 1,650 GBP net, about 20 hours a week counted once in your week. Holiday is pro-rata too: 14 days a year instead of 28'));
}

/* 3. Contractor: day rate, vehicles, IR35, gaps, no printer. */
{
  const S = mk('gbr');
  const sole = wc.contractQuote(S, 'contractor', { vehicle: 'sole' });
  const limited = wc.contractQuote(S, 'contractor', { vehicle: 'limited' });
  const umbrella = wc.contractQuote(S, 'contractor', { vehicle: 'umbrella' });
  assert.equal(sole.dayRate, 273);
  assert.equal(sole.expectedBilled, 4368);
  assert.ok(limited.line.includes('outside IR35'));
  assert.ok(umbrella.line.includes('inside IR35'));
  assert.ok(limited.net > umbrella.net,
    'outside IR35 keeps more than inside, and the card says why');
  assert.ok(umbrella.line.includes('no paid holiday, no sick pay and no employer pension'));
  /* No printer: expected month (5 typical + 1 gap in 6) against the
     employee's net + pension money, in every country/vehicle. */
  for (const c of COUNTRY_IDS) {
    const Sc = mk(c);
    for (const vehicle of ['sole', 'limited', 'umbrella']) {
      const q = wc.contractQuote(Sc, 'contractor', { vehicle });
      if (!q.ok) continue;
      const expected = (5 * q.net + q.gapNet) / 6;
      assert.ok(expected < q.employeeNet + q.employeePension,
        `${c}/${vehicle}: expected contractor month ${Math.round(expected)} is not ahead of employee ${q.employeeNet}+${q.employeePension}`);
      assert.ok(q.gapNet < q.net / 2, `${c}/${vehicle}: gap month bites`);
    }
  }
  /* Era: no IR35 / umbrella before their time. */
  const old = mk('gbr', { year: 1990 });
  assert.equal(wc.contractQuote(old, 'contractor', { vehicle: 'umbrella' }).ok, false);
  assert.ok(wc.contractQuote(old, 'contractor', { vehicle: 'limited' }).line
    .includes('There is no IR35 yet in this era'));
  assert.equal(wc.contractQuote(mk('deu'), 'contractor', { vehicle: 'umbrella' }).ok, false,
    'umbrella is not invented where it is not a route');
  assert.ok(wc.contractQuote(mk('deu'), 'contractor', { vehicle: 'sole' }).line
    .includes('bogus self-employment (Scheinselbständigkeit) policed'));
}

/* 4. Era and country locks are honest. */
{
  assert.equal(wc.contractQuote(mk('gbr', { year: 1970 }), 'agency').ok, false);
  assert.equal(wc.contractQuote(mk('gbr', { year: 1980 }), 'zero_hours').ok, false);
  assert.equal(wc.contractQuote(mk('fra'), 'zero_hours').ok, false);
  assert.ok(wc.contractQuote(mk('fra'), 'zero_hours').block.includes(
    'Zero-hours contracts are not a lawful shape here (modelled).'));
  const gulf = mk('uae', { citizenships: ['egy'], home: 'egy' });
  for (const t of ['agency', 'zero_hours', 'contractor'])
    assert.equal(wc.contractQuote(gulf, t).ok, false, `sponsored expat: ${t} refused`);
  assert.equal(wc.contractQuote(gulf, 'fixed_term').ok, true,
    'a fixed term with the sponsor is the Gulf road');
  assert.equal(wc.contractQuote(gulf, 'permanent', { pattern: 'job_share' }).ok, false);
}

/* 5. Change lands on the job record; hours counted once; old save safe. */
{
  const S = mk('gbr');
  assert.equal(wc.contractTypeOf(S), 'permanent', 'absent terms = permanent (old save)');
  assert.equal(ce.getJobContract(S).contractType, 'Permanent contract');
  const r = wc.changeContract(S, 'permanent', { pattern: 'job_share' });
  assert.equal(r.ok, true);
  assert.equal(S.career.job.monthlyGross, 2000);
  assert.equal(S.career.job.weeklyHours, 20);
  assert.equal(ce.getJobContract(S).contractType, 'Permanent contract, job-share');
  assert.equal(wp.downshiftQuote(S).ok, false,
    'downshift does not double-count pattern hours');
  /* Back to full permanent restores the stored full wage exactly. */
  assert.equal(wc.changeContract(S, 'fixed_term').ok, true);
  assert.equal(S.career.job.monthlyGross, 4160);
  assert.equal(wc.changeContract(S, 'permanent').ok, true);
  assert.equal(S.career.job.monthlyGross, 4000);
  assert.equal(S.career.job.weeklyHours, 40);
}

/* 6. Agency equal-treatment step and conversion fee gate. */
{
  const S = mk('gbr');
  wc.changeContract(S, 'agency');
  assert.equal(S.career.job.monthlyGross, 3680);
  assert.equal(wc.convertAgencyToPermanent(S).ok, false,
    'conversion refused while the fee runs');
  S.month += 3; wc.tickWorkContractsMonthly(S);
  assert.equal(S.career.job.monthlyGross, 4000, 'equal treatment steps pay up');
  journalHas(S, 'Equal treatment on your agency assignment at Acme: pay steps up to 4,000 GBP gross a month, the direct-hire rate, from this month (modelled).');
  S.month += 3;
  assert.equal(wc.convertAgencyToPermanent(S).ok, true, 'fee-free conversion lands');
  assert.equal(wc.contractTypeOf(S), 'permanent');
}

/* 7. Fixed-term expiry: conversion at 55+, expiry below, no leaving pay. */
{
  const good = mk('gbr', { performance: 70 });
  wc.changeContract(good, 'fixed_term');
  good.year += 1; wc.tickWorkContractsMonthly(good);
  assert.equal(wc.contractTypeOf(good), 'permanent');
  assert.equal(good.career.job.monthlyGross, 4000, 'premium ends on conversion');
  const bad = mk('gbr', { performance: 40 });
  wc.changeContract(bad, 'fixed_term');
  const cash0 = bad.money.cash;
  bad.year += 1; wc.tickWorkContractsMonthly(bad);
  assert.equal(bad.career.employed, false);
  assert.equal(bad.career.job, null);
  assert.equal(bad.money.cash, cash0, 'expiry pays no leaving pay');
  assert.ok((bad.journal || []).some(j => j.text.includes(
    'Expiry is not a dismissal, so no leaving pay is owed and there is no tribunal road')));
}

/* 8. Variable months settle exactly (bounded actuals, quote=charge). */
{
  const t = { type: 'zero_hours', fullGross: 4000, fullHours: 40 };
  const lo = wc.contractMonthActuals(t, 0), hi = wc.contractMonthActuals(t, 0.999);
  assert.equal(lo.hours, 16); assert.equal(hi.hours, 44);
  assert.equal(lo.holidayAccrual, Math.round(lo.gross * 0.1207));
  const ct = { type: 'contractor', dayRate: 273 };
  assert.equal(wc.contractMonthActuals(ct, 0).gap, true);
  assert.equal(wc.contractMonthActuals(ct, 0).days, 4);
  assert.ok(wc.contractMonthActuals(ct, 0.999).days <= 20);
  /* Settlement delta lands the month at exactly the actual net. */
  const S = mk('gbr');
  wc.changeContract(S, 'contractor', { vehicle: 'limited' });
  const salaryNet = netOf(S, S.career.job.monthlyGross);
  const out = wc.settleWorkContractsMonth(S, {});
  const delta = out.lines.reduce((n, l) => n + l.amount, 0);
  const j = (S.journal || []).find(x => x.text.startsWith('Contractor month')
    || x.text.startsWith('Gap month'));
  assert.ok(j, 'contractor month journalled with its figures');
  assert.equal(out.pensionGap, true, 'no employer pension accrues');
  assert.ok(salaryNet + delta > 0 && salaryNet + delta < 4720);
}

/* 9. Bonuses, bond, relocation: exact taper clawback. */
{
  const S = mk('gbr');
  S.career.job.monthsAtFirm = 1; S.career.job.monthsInRole = 1;
  const q = wc.clawbackQuote(S, 'signing');
  assert.equal(q.amount, 4000); assert.equal(q.net, 2117); assert.equal(q.tax, 1883);
  const cash0 = S.money.cash;
  assert.equal(wc.takeClawbackDeal(S, 'signing').ok, true);
  assert.equal(S.money.cash - cash0, 2117, 'quote net is the cash that lands');
  assert.equal(wc.clawbackStanding(S)[0].owedNow, 4000);
  S.month += 12;
  assert.equal(wc.clawbackStanding(S)[0].owedNow, 2000, 'halfway, half owed');
  const cash1 = S.money.cash;
  const res = ce.resignCurrentJob(S);
  assert.equal(res.ok, true);
  assert.ok(cash1 - S.money.cash >= 2000, 'voluntary leaving repays the taper');
  assert.ok((S.journal || []).some(j => j.text ===
    'Leaving Acme inside the taper repaid 2,000 GBP of the signing bonus, the unexpired share, exact to the month (modelled clawback).'));
  /* Employer-ended waives. */
  const S2 = mk('gbr');
  assert.equal(wc.takeClawbackDeal(S2, 'retention').ok, true);
  const owed = wc.clawbackStanding(S2)[0].owedNow;
  assert.equal(owed, 8000);
  const cash2 = S2.money.cash;
  const settled = wc.settleContractLeaving(S2, false);
  assert.equal(settled.waived, 8000); assert.equal(S2.money.cash, cash2);
  /* Relocation: housing allowance months + clawback joins. */
  const S3 = mk('uae', { citizenships: ['egy'], home: 'egy' });
  const rq = wc.clawbackQuote(S3, 'relocation');
  assert.equal(rq.amount, 6000); assert.equal(rq.housing.monthly, 1200);
  assert.ok(rq.line.includes('tax equalisation modelled'));
  wc.takeClawbackDeal(S3, 'relocation');
  const out = wc.settleWorkContractsMonth(S3, {});
  assert.equal(out.lines[0].amount, 1200, 'housing lands in full, tax equalised');
  assert.equal(wc.clawbackStanding(S3)[0].total, 7200,
    'housing paid joins the clawback total');
  /* Training bond words; agency/contractor cannot take deals. */
  assert.ok(wc.clawbackQuote(mk('gbr'), 'training_bond').line.includes(
    'The training itself is yours to keep wherever you work next; only the money tapers.'));
  const S4 = mk('gbr'); wc.changeContract(S4, 'contractor', { vehicle: 'sole' });
  assert.equal(wc.clawbackQuote(S4, 'retention').ok, false);
}

/* 10. Rights differ by type: severance scale + tribunal road. */
{
  assert.equal(wc.contractSeveranceScale('permanent'), 1);
  assert.equal(wc.contractSeveranceScale('zero_hours'), 0.5);
  assert.equal(wc.contractSeveranceScale('agency'), 0);
  assert.equal(wc.contractSeveranceScale('contractor'), 0);
  const S = mk('gbr');
  const permSev = ca.securitySummary(S).severanceAmount;
  wc.changeContract(S, 'agency');
  assert.equal(ca.securitySummary(S).severanceAmount, 0,
    'agency carries no redundancy pay on the card');
  wr.recordDismissalCase(S, { kind: 'dismissed', employer: 'Acme', gross: 3680,
    tenureMonths: 24, warnings: 0, performance: 70, contractType: 'agency' });
  assert.ok(wr.tribunalQuote(S).block.includes(
    'on an agency assignment the agency was your employer, not the hirer'));
  wr.recordDismissalCase(S, { kind: 'dismissed', employer: 'Acme', gross: 4720,
    tenureMonths: 24, warnings: 0, performance: 70, contractType: 'contractor' });
  assert.ok(wr.tribunalQuote(S).block.includes(
    'a contractor engagement carries none of an employee\'s dismissal rights'));
  assert.ok(permSev > 0);
}

/* 11. UI renders the card with buttons and modelled label. */
{
  const S = mk('gbr');
  const html = views.renderWorkTab ? '' : '';
  const { renderWorkContractsHtml } = await import('../src/ui/jobCards.js');
  const card = renderWorkContractsHtml(S);
  assert.ok(card.includes('<strong>Work contracts</strong>'));
  assert.ok(card.includes('data-action="work-contract"'));
  assert.ok(card.includes('modelled, not sourced law'));
  assert.ok(card.includes('Zero-hours contract'));
  assert.ok(card.includes('Retention bonus'));
  assert.ok(!card.includes('undefined') && !card.includes('NaN'));
  assert.equal(html, '');
}

console.log('weak36-c work contracts: all assertions passed');
