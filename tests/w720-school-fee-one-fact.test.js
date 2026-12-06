/* v720 THE FEE ROW AND THE CHARGE READ ONE FACT, and a fee nobody can pay is not stamped paid.
   Reading the school screens as a stranger turned up three faults:
   1. a card saying "you pay it" for a fee nobody could pay, and a yearly charge that then moved no
      money and wrote nothing;
   2. the fee of a school he had already left, printed at 18 as if he still owed it;
   3. one tutor price printed as a term on one line and a school year on the next.
   This holds all three, plus the two smaller ones: a French-curriculum school with no French on the
   card, and a university projection shown to a six-year-old. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickEducationYearly, schoolAnnualFee, schoolFeePayer, hireTutor, settleSchoolFee } from '../src/systems/careerEducationEngine.js';
import { getSchoolsFor } from '../src/data/institutions.js';
import { renderEducationTabHtml } from '../src/ui/views.js';
import { renderMonthlyCashflowSlipHtml as renderCashflow } from '../src/ui/documents.js';
import { formatMoney } from '../src/data/countries.js';
import { educationFamilyPayers } from '../src/systems/educationFunding.js';

function life(age, year, tier = 'middle') {
  const S = createNewLifeState({ seed: 91, country: 'egy', familyTier: tier, birthYear: 1990 });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 4;
  S.education.stage = age < 12 ? 'primary' : 'middle';
  const priv = getSchoolsFor('egy', year).find(s => s.tier === 'private');
  S.education.schoolId = priv.id; S.education.schoolName = priv.name; S.education.schoolTier = priv.tier;
  return { S, priv };
}
/* A family with nothing: no savings, no income to accrue, no reserve, and no cash in his pocket. */
const noMoney = (S) => {
  S.money.cash = 0;
  for (const p of educationFamilyPayers(S)) {
    if (!p.career) continue;
    p.career.savingsLocal = 0;
    p.career.monthlyIncomeNative = 0;
  }
  S.education.familyReserve = { local: 0, years: 0, setYear: S.year, country: S.country, eraIndexed: true };
};

/* 1a. The private fee is out of reach: he moves to a state school, and the year is charged there,
   in the record, not stamped paid in silence. */
{
  const { S } = life(12, 2002);
  noMoney(S);
  S.player.age = 13; S.year = 2003;
  tickEducationYearly(S);
  const charge = (S.education.feeCharges || []).slice(-1)[0];
  assert.ok(charge, 'the year must leave a record');
  assert.equal(S.education.schoolTier, 'state', 'the fallback is a state school, not only a free one');
  assert.ok(charge.payer === 'family' || charge.payer === 'self', 'the state fee is actually charged');
  assert.ok(Math.round(charge.amount) === Math.round(schoolAnnualFee(S, getSchoolsFor('egy', S.year).find(s => s.id === S.education.schoolId))));
  assert.ok(/could not be paid\. You moved to/.test(S.journal.map(j => j.text).join('\n')), 'the move must be written down');
  const html = renderEducationTabHtml(S, {});
  assert.ok(!/you pay it/.test(html), 'the card must not say he pays a fee he cannot pay');
}

/* 1b. The last resort: no school in the pool can be paid, so the year is waived in words rather
   than stamped paid in silence. Forced by making every school in the pool cost more than the
   family has, because a state fee of 32 EGP is always reachable in a normal life. */
{
  const { S } = life(12, 2002);
  noMoney(S);
  S.player.age = 13; S.year = 2003;
  const pool = getSchoolsFor('egy', 2003);
  const saved = pool.map(sc => sc.annualTuition2026);
  pool.forEach(sc => { sc.annualTuition2026 = 1000000000; });
  try {
    settleSchoolFee(S);
  } finally { pool.forEach((sc, i) => { sc.annualTuition2026 = saved[i]; }); }
  const charge = (S.education.feeCharges || []).slice(-1)[0];
  assert.ok(charge, 'a waived year is still a record');
  assert.equal(charge.payer, 'waived', 'a fee nobody can pay is waived, not marked paid');
  assert.ok(/was waived/.test(S.journal.map(j => j.text).join('\n')), 'the waiver must be a journal line');
  const slip = renderCashflow(S);
  assert.ok(/waived/.test(slip), 'the statement must say the year was waived');
}

/* 2. A family that can pay still pays, and still gets its line. */
{
  const { S, priv } = life(12, 2002, 'wealthy');
  S.player.age = 13; S.year = 2003;
  const fee = schoolAnnualFee(S, priv);
  tickEducationYearly(S);
  const charge = (S.education.feeCharges || []).slice(-1)[0];
  assert.equal(charge.payer, 'family');
  assert.equal(Math.round(charge.amount), Math.round(fee));
  assert.ok(/paid from your family's savings/.test(S.journal.map(j => j.text).join('\n')));
  assert.ok(/your family pays it/.test(renderEducationTabHtml(S, {})), 'the card must still say the family pays');
}

/* 3. No fee row for a school he has left; the last fee and its year instead. */
{
  const { S, priv } = life(17, 2007);
  S.education.feeCharges = [{ year: 2007, month: 4, amount: 11465, payer: 'family', school: priv.name, schoolYear: 2007, country: 'egy' }];
  S.player.age = 18; S.year = 2008; S.education.stage = 'graduated_high';
  const html = renderEducationTabHtml(S, {});
  assert.ok(!/11,465 EGP a year/.test(html), 'a school he has left must not print an annual fee');
  assert.ok(/No fee now\. The last one was/.test(html), 'the file must show the last fee and the year it was for');
  assert.ok(/school year 2007/.test(html));
}

/* 4. The tutor is priced for the school year, in every line, and the age lock has its spaces. */
{
  const { S } = life(13, 2003);
  const html = renderEducationTabHtml(S, {});
  assert.ok(!/\/term/.test(html), 'the tutor tip must not price a term');
  assert.ok(/\/school year/.test(html), 'the tutor tip must price the school year');
  assert.ok(!/ages12to17/.test(html), 'the age lock must have its spaces');
  /* the lock only prints while he is outside the ages it names */
  const nine = life(9, 1999).S;
  const h9 = renderEducationTabHtml(nine, {});
  assert.ok(/ages 12 to 17/.test(h9), 'the age lock must read with its spaces');
  const r = hireTutor(S);
  assert.ok(!/term/.test(String(r.msg || '')), 'the engine message must not say term: ' + r.msg);
  assert.ok(!/term/.test(S.journal.map(j => j.text).join(' ')), 'the journal must not say term');
}

/* 5. The university projection waits until the exam is close. */
{
  const young = life(6, 1996).S;
  assert.ok(!/Projection \(not a result\)/.test(renderEducationTabHtml(young, {})), 'a six-year-old must not be shown a university projection');
  const teen = life(14, 2004).S;
  assert.ok(/Projection \(not a result\)/.test(renderEducationTabHtml(teen, {})), 'a fourteen-year-old sees the projection');
}

/* 6. A French-curriculum school puts French on the card. */
{
  const { S, priv } = life(6, 1996);
  assert.ok(/french|sainte|collège/i.test(priv.name), 'fixture: the private school here is a French one');
  S.player.age = 7; S.year = 1997;
  tickEducationYearly(S);
  assert.ok(S.education.languages.some(l => /^French/i.test(l)), 'a French-curriculum school must list French: ' + S.education.languages.join(', '));
  assert.ok(/French/.test(renderEducationTabHtml(S, {})), 'the card must show the French the school teaches');
}

console.log('w720 ok');
