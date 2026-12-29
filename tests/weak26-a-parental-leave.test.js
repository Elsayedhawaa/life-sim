/* Weak26-A parental leave and family benefits.
   Before (measured): maternity was one hospital-bill label in one
   file, paternity and child benefit existed in no file, and the one
   parental button charged half a month's net for a flat 30 days in
   every country and era. Every figure below is modelled and the
   screens say so; no line claims sourced law. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import {
  FAMILY_BENEFIT_RULES, leaveQuote, startFamilyLeave, endFamilyLeave,
  restoreFullTime, childBenefitQuote, claimChildBenefit,
  settleFamilyBenefitsMonth, familyBenefitsStanding,
} from '../src/systems/parentalLeave.js';
import { settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { requestLeave } from '../src/systems/careerActions.js';
import { makeRedundant } from '../src/systems/careerConsequences.js';
import { childProgramQuote, enrollChildInProgram } from '../src/systems/marriageFamilyEngine.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
function life(country = 'gbr', year = 2026, gender = 'f', gross = 3000) {
  const S = createNewLifeState({ country, birthYear: year - 32, seed: 7, familyTier: 'middle' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = 32; S.player.gender = gender;
  S.money.cash = 1e7; S.activeScene = null; S.sceneQueue = [];
  S.career.employed = true;
  S.career.job = { title: 'Nurse', track: 'health', employer: 'City Hospital',
    monthlyGross: gross, performance: 80, monthsInRole: 36, monthsAtFirm: 36 };
  return S;
}
function baby(S, { age = 0, birthMonth = 5, kind = null } = {}) {
  const ch = createPerson(S, { age, role: 'child', nationality: S.country,
    birthYear: S.year - age, birthMonth });
  ch.alive = true; ch.residenceCountry = S.country; ch.parentIds = ['player'];
  if (kind) {
    ch.adoptionKind = kind; ch.adoptedYear = S.year; ch.adoptedMonth = 5;
    if (kind === 'foster') { ch.fosterPlacedAt = S.year * 12 + 5; ch.fosterAllowance = 500; }
  }
  S.people[ch.id] = ch; S.relations.childIds.push(ch.id);
  return ch;
}

/* All 18 countries carry a rule; quotes are whole sentences. */
assert.deepEqual(Object.keys(FAMILY_BENEFIT_RULES).sort(),
  ['aus', 'bra', 'can', 'che', 'deu', 'egy', 'fra', 'gbr', 'ind', 'ita',
   'jpn', 'nld', 'sau', 'sgp', 'swe', 'tur', 'uae', 'usa']);
{
  const S = life('gbr'); baby(S);
  assert.equal(leaveQuote(S, 'maternity').line,
    'Maternity leave here: 1.5 months at 100% pay (2,370 GBP a month, employer top-up included), then 1.5 months at 55% pay (1,398 GBP a month, employer top-up included), then 6 months at 45% pay (1,182 GBP a month), then 3 months at 0% pay (0 GBP a month), 12,744 GBP in all (modelled). Your job at City Hospital is protected for 12 months; you cannot be made redundant in that time (modelled).');
  assert.equal(childBenefitQuote(S).line,
    'Child benefit: 110 GBP a month for each of 1 child under 16, 110 GBP a month in all (modelled). It stops as each child reaches 16.');
  const dad = life('gbr', 2026, 'm'); baby(dad);
  assert.equal(leaveQuote(dad, 'paternity').line,
    'Paternity leave here: 0.5 months at 55% pay (1,398 GBP a month, employer top-up included), 699 GBP in all (modelled). Your job at City Hospital is protected for 3.5 months; you cannot be made redundant in that time (modelled).');
  assert.equal(leaveQuote(dad, 'maternity').block,
    'Maternity leave is for the mother. Paternity or parental leave is your road (modelled).');
  const egy = life('egy', 2026, 'f', 20000); baby(egy);
  assert.equal(leaveQuote(egy, 'maternity').line,
    'Maternity leave here: 3 months at 100% pay (15,718 EGP a month), 47,154 EGP in all (modelled). Your job at City Hospital is protected for 3 months; you cannot be made redundant in that time (modelled).');
  assert.equal(childBenefitQuote(egy).block,
    'There is no monthly child benefit here in 2026 in this game (modelled). Children are supported through pay, leave and the nursery subsidy instead.');
  const usa = life('usa', 2026, 'f', 5000); baby(usa);
  assert.equal(leaveQuote(usa, 'maternity').line,
    'Maternity leave here: 1.5 months at 60% pay (2,560 USD a month, employer top-up included), then 1.5 months at 0% pay (0 USD a month), 3,840 USD in all (modelled). Your job at City Hospital is protected for 3 months; you cannot be made redundant in that time (modelled).');
  /* Era: no paternity leave in 1965, shorter maternity. */
  const oldDad = life('gbr', 1965, 'm', 300); baby(oldDad);
  assert.equal(leaveQuote(oldDad, 'paternity').block,
    'There is no paid or protected paternity leave here in 1965 in this game (modelled). Time off would be unpaid leave or vacation.');
  const oldMum = life('gbr', 1965, 'f', 300); baby(oldMum);
  assert.equal(leaveQuote(oldMum, 'maternity').months, 7.2);
  /* Short tenure in the USA: time protected, pay not. */
  const newHire = life('usa', 2026, 'f', 5000); baby(newHire);
  newHire.career.job.monthsAtFirm = 4; newHire.career.job.monthsInRole = 4;
  assert.ok(leaveQuote(newHire, 'maternity').line.includes(
    'With under 12 months at this employer the time is protected but unpaid here (modelled).'));
  assert.equal(leaveQuote(newHire, 'maternity').totalNet, 0);
}

/* Quote = charge in the settled month: leave pay in place of salary,
   child benefit beside it, each at the quoted figure. */
{
  const S = life('deu', 2026, 'f', 4000); baby(S);
  const q = leaveQuote(S, 'parental');
  assert.equal(q.schedule[0].monthlyNet, 1719);
  assert.equal(startFamilyLeave(S, 'parental').msg,
    'Parental leave started: 12 months, 20,628 EUR in all (modelled). Your job is protected while it runs.');
  assert.equal(claimChildBenefit(S).msg,
    'Child benefit claimed: 250 EUR a month (modelled), from the next settled month.');
  S.month = 7;
  settleHouseholdMonth(S);
  const parts = S.money.lastMonthSummary.incomeParts;
  const leaveLine = parts.find(p => /Parental leave pay/.test(p.label));
  assert.equal(leaveLine.amount, 1719, 'settled leave pay is the quoted figure');
  assert.equal(leaveLine.label,
    'Parental leave pay at 65% (modelled, 11 months of leave left after this)');
  assert.ok(!parts.some(p => /Pay from City Hospital/.test(p.label)),
    'salary does not pay beside leave pay');
  const benefitLine = parts.find(p => /Child benefit/.test(p.label));
  assert.equal(benefitLine.amount, 250);
  assert.equal(benefitLine.label, 'Child benefit for 1 child (modelled)');
  /* No second leave, no sick leave on top, no redundancy. */
  assert.equal(startFamilyLeave(S, 'maternity').ok, false);
  assert.equal(requestLeave(S, 'sick').msg,
    'You are on family leave. Sick, vacation and unpaid leave do not run on top of it, and leave pay never doubles with sick pay (modelled).');
  assert.equal(makeRedundant(S, { force: true }).msg,
    'Your job is protected while family leave runs (modelled). You cannot be made redundant in that time.');
  assert.equal(S.career.employed, true);
  /* Unemployment month: leave pay does not double. */
  const out = settleFamilyBenefitsMonth(S, { unemploymentPaidThisMonth: true });
  assert.equal(out.leavePay, 0);
  assert.ok(S.journal.some(j => j.text ===
    'Pay while you have no job paid this month, so family-leave pay did not. The two never pay together (modelled).'));
  /* Return part-time, then full-time, at exact gross figures. */
  assert.equal(endFamilyLeave(S, 'part').msg,
    'Back at City Hospital part-time, 1,800 EUR gross a month (modelled).');
  assert.equal(S.career.job.employmentFraction, 0.45);
  assert.equal(restoreFullTime(S).msg,
    'Full-time hours restored at City Hospital, 4,000 EUR gross a month (modelled).');
  assert.equal(S.career.job.monthlyGross, 4000);
  /* The same leave does not run twice for the same child. */
  assert.equal(startFamilyLeave(S, 'parental').msg,
    'You already took parental leave for this child. It does not run twice for the same arrival (modelled).');
}

/* Child benefit taper, age cap and foster exclusion. */
{
  const S = life('gbr', 2026, 'f', 6000); baby(S); baby(S, { age: 17 });
  const q = childBenefitQuote(S);
  assert.equal(q.children, 1, 'the 17-year-old is past the cap of 16');
  assert.ok(q.taperCut > 0 && q.monthly < 110, 'high household income tapers the benefit');
  assert.ok(q.line.includes('(modelled taper)'));
  const foster = life('gbr'); baby(foster, { age: 3, kind: 'foster' });
  assert.equal(childBenefitQuote(foster).ok, false,
    'a foster child is covered by the allowance, never both');
  assert.ok(childBenefitQuote(foster).block.includes(
    'A foster child is covered by the fostering allowance instead, never both.'));
}

/* Adoption and fostering leave; Gulf expat limits; self-employed. */
{
  const S = life('deu', 2026, 'm', 4000); baby(S, { age: 2, kind: 'adoption' });
  const q = leaveQuote(S, 'adoption');
  assert.equal(q.ok, true, q.block);
  assert.equal(q.months, 12);
  assert.equal(leaveQuote(S, 'paternity').block,
    'A placed child opens adoption or parental leave here, not paternity leave (modelled).');
  const fost = life('deu', 2026, 'f', 4000); baby(fost, { age: 2, kind: 'foster' });
  assert.equal(leaveQuote(fost, 'adoption').months, 6, 'foster leave is half the adoption length');
  const expat = life('sau', 2026, 'f', 8000); baby(expat);
  expat.legal.citizenships = ['egy']; expat.legal.residency = { kind: 'gulf_iqama', country: 'sau' };
  assert.equal(childBenefitQuote(expat).block,
    'Monthly child benefit here is for citizens only in this game (modelled). As an expatriate you do not receive it.');
  assert.ok(leaveQuote(expat, 'maternity').line.includes(
    'As an expatriate here there is no employer top-up and no monthly child benefit (modelled).'));
  const citizen = life('sau', 2026, 'f', 8000); baby(citizen);
  assert.equal(childBenefitQuote(citizen).monthly, 300);
  const selfDeu = life('deu', 2026, 'f', 0); baby(selfDeu);
  selfDeu.career.employed = false; selfDeu.career.job = null;
  selfDeu.career.businesses = [{ id: 'b1', dead: false, lastPL: { profit: 5000, year: 2026, month: 6 } }];
  const sq = leaveQuote(selfDeu, 'maternity');
  assert.equal(sq.ok, true, sq.block);
  assert.equal(sq.schedule[0].pct, 80, 'self-employed pay is four fifths of the employee share');
  assert.ok(sq.line.includes('there is no job to protect'));
  const selfEgy = life('egy', 2026, 'f', 0); baby(selfEgy);
  selfEgy.career.employed = false; selfEgy.career.job = null;
  selfEgy.career.businesses = [{ id: 'b1', dead: false, lastPL: { profit: 50000, year: 2026, month: 6 } }];
  assert.equal(leaveQuote(selfEgy, 'maternity').block,
    'Self-employed parents get no family-leave pay here in this game (modelled). Your income stops while you are away, so plan for that gap.');
}

/* Nursery subsidy inside the one quote: button price = charge. */
{
  const S = life('fra', 2026, 'f', 3000);
  const ch = baby(S, { age: 3 });
  assert.equal(claimChildBenefit(S).ok, true);
  const q = childProgramQuote(S, ch.id, 'nursery', 'standard');
  assert.equal(q.subsidyPct, 40);
  assert.equal(q.cost, Math.round(q.fullCost * 0.6));
  assert.ok(q.effectLine.includes('Nursery subsidy covers 40% of the fee (modelled, through your child benefit claim).'));
  const cash0 = S.money.cash;
  assert.equal(enrollChildInProgram(S, ch.id, 'nursery', 'standard').ok, true);
  assert.equal(cash0 - S.money.cash, q.cost, 'the charge is the quoted subsidised price');
}

/* Old save: corrupt records dropped, nothing charged; card renders. */
{
  const S = life('gbr'); baby(S);
  S.familyBenefits = { leave: { kind: 'maternity', monthsLeft: 'lots', schedule: [] },
    childBenefit: 'yes', usedLeave: 42 };
  const st = familyBenefitsStanding(S);
  assert.equal(st.leave, null);
  assert.equal(st.benefit.claimed, false);
  const html = text(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html.includes('Parental leave and family benefits'));
  assert.ok(html.includes('Start maternity leave · 12 months, 12,744 GBP in all (modelled)'));
  assert.ok(html.includes('Claim child benefit · 110 GBP a month (modelled)'));
  assert.ok(html.includes('Leave pay, job protection, child benefit and nursery subsidy here are modelled, not sourced law.'));
  assert.ok(!html.includes('NaN'));
  startFamilyLeave(S, 'maternity');
  const html2 = text(renderPeopleTabHtml(S, { peopleSub: 'marriage' }));
  assert.ok(html2.includes('Return to work full-time now'));
  assert.ok(html2.includes('Return part-time instead'));
  assert.ok(!html2.includes('Start maternity leave'), 'no second leave is offered while one runs');
}

console.log('weak26-a parental leave and family benefits ok');
