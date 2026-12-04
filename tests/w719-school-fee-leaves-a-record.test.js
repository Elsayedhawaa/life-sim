/* v719 MONEY THAT MOVES LEAVES A LINE. The annual school fee was taken with nothing written down:
   the family's savings fell, or his own cash did, and neither the journal nor the monthly statement
   said why. One charge now writes one journal line and one statement row, naming the school, the
   school year and the pocket that paid. The figure is the year's fee as charged, never a twelfth. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { tickEducationYearly, schoolAnnualFee } from '../src/systems/careerEducationEngine.js';
import { getSchoolsFor } from '../src/data/institutions.js';
import { renderMonthlyCashflowSlipHtml } from '../src/ui/documents.js';
import { formatMoney } from '../src/data/countries.js';

function lifeWithPrivateSchool(familyTier) {
  const S = createNewLifeState({ seed: 77, country: 'egy', familyTier, birthYear: 1990 });
  ensureExtendedState(S);
  S.player.age = 12; S.year = 2005; S.month = 4;
  S.education.stage = 'primary';
  const priv = getSchoolsFor('egy', 2005).find(s => s.tier === 'private');
  S.education.schoolId = priv.id; S.education.schoolName = priv.name; S.education.schoolTier = priv.tier;
  return { S, priv };
}

/* The family pays: a journal line, a statement row, and the amount is the year's fee. */
{
  const { S, priv } = lifeWithPrivateSchool('wealthy');
  S.player.age = 13; S.year = 2006;
  const fee = schoolAnnualFee(S, priv);
  assert.ok(fee > 0);
  tickEducationYearly(S);

  const line = S.journal.map(j => j.text).find(t => /School fees/.test(t));
  assert.ok(line, 'the charge must leave a journal line');
  assert.ok(line.includes(formatMoney(fee, S.country)), 'the journal line must carry the amount charged');
  assert.ok(/family's savings/.test(line), 'the journal line must say which pocket paid');
  assert.ok(new RegExp(String(S.year)).test(line), 'the journal line must name the school year');

  const charges = S.education.feeCharges || [];
  assert.equal(charges.length, 1, 'one charge, one record');
  assert.equal(Math.round(charges[0].amount), Math.round(fee), 'the record holds the fee as charged');
  assert.equal(charges[0].payer, 'family');
  assert.equal(charges[0].month, S.month);

  const slip = renderMonthlyCashflowSlipHtml(S);
  assert.ok(/School fees this month/.test(slip), 'the statement must carry the fee in the month it lands');
  assert.ok(slip.includes(formatMoney(fee, S.country)), 'the statement row must carry the amount charged');
  assert.ok(/paid from your family's savings/.test(slip), 'the statement row must say who paid');
  assert.ok(slip.includes(priv.name), 'the statement row must name the school');
  assert.ok(!slip.includes(formatMoney(Math.round(fee / 12), S.country)), 'an annual fee must not be turned into a monthly figure');
}

/* He pays: the same record, naming his own money, and his cash moves by the fee. */
{
  const { S, priv } = lifeWithPrivateSchool('struggling');
  S.player.age = 13; S.year = 2006;
  const fee = schoolAnnualFee(S, priv);
  S.money.cash = fee * 4;
  const cashBefore = S.money.cash;
  tickEducationYearly(S);

  const line = S.journal.map(j => j.text).find(t => /School fees/.test(t));
  assert.ok(line && /own money/.test(line), 'a self-paid charge must say so');
  assert.equal(Math.round(cashBefore - S.money.cash), Math.round(fee), 'his cash must move by exactly the fee');
  const slip = renderMonthlyCashflowSlipHtml(S);
  assert.ok(/paid from your own money/.test(slip), 'the statement must say the fee came from his money');
  assert.ok(slip.includes(formatMoney(fee, S.country)));
}

console.log('w719 ok');
