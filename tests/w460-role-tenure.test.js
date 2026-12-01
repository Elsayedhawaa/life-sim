/* v460: the staff badge must not call the eligibility clock "in the role".

   The badge printed job.monthsInRole as "<n> years in the role". That counter
   runs from hire across an automatic promotion and is reset to 0 by a promotion
   the player applies for, so under a 2027 promotion a player read "8 years 10
   months in the role" with about six of those years served under the old title.
   The badge now prints the firm tenure and, separately, the time under the
   current title. These tests pin both numbers, the old-save read, and the fact
   that the eligibility rules still see the field they always saw. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderStaffBadgeHtml, tenureParts } from '../src/systems/careerWork.js';
import { tickCareerMonthly } from '../src/systems/careerEducationEngine.js';

const badgeText = S => renderStaffBadgeHtml(S).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function employedSave(overrides = {}) {
  const S = createNewLifeState({ country: 'egy', city: 'Cairo', year: 2026, playerName: 'Tester' });
  ensureExtendedState(S);
  S.year = 2035; S.month = 3; S.player.age = 35;
  S.career.employed = true;
  S.career.job = {
    employer: 'Atelier Nile', title: 'Senior Architect', track: 'architect', level: 3,
    monthlyGross: 42000, startYear: 2026, monthsInRole: 106, performance: 78, workMode: 'normal',
    ...overrides
  };
  return S;
}

// 1. A save written by this build carries both counters, and they differ.
{
  const S = employedSave({ monthsAtFirm: 106, titleSince: 2027 * 12 + 1, titleSinceTitle: 'Senior Architect' });
  S.career.lastPromotion = { at: 2027 * 12 + 1, employer: 'Atelier Nile', title: 'Senior Architect' };
  const parts = tenureParts(S, S.career.job);
  assert.equal(parts.atFirm, 106, 'firm tenure comes from monthsAtFirm');
  assert.equal(parts.inTitle, 98, 'time under the current title comes from titleSince');
  const text = badgeText(S);
  assert.match(text, /8 years 10 months at the firm/);
  assert.match(text, /8 years 2 months as Senior Architect/);
  assert.ok(!/in the role/.test(text), 'the badge must not call the eligibility clock "in the role"');
}

// 2. An old save has neither field: read it from the last promotion, never guess.
{
  const S = employedSave();
  S.career.lastPromotion = { at: 2027 * 12 + 1, employer: 'Atelier Nile', title: 'Senior Architect' };
  const parts = tenureParts(S, S.career.job);
  assert.equal(parts.atFirm, 106, 'monthsInRole plus the months since the promotion');
  assert.equal(parts.inTitle, 98);
  const text = badgeText(S);
  assert.match(text, /8 years 10 months at the firm/);
  assert.match(text, /8 years 2 months as Senior Architect/);
}

// 3. An old save with no promotion on record claims no title tenure at all.
{
  const S = employedSave({ monthsInRole: 30 });
  const parts = tenureParts(S, S.career.job);
  assert.equal(parts.atFirm, 30);
  assert.equal(parts.inTitle, null, 'with nothing on record, no title tenure is invented');
  const text = badgeText(S);
  assert.match(text, /2 years 6 months at the firm/);
  assert.ok(!/ as /.test(text), 'no "as <title>" line without a recorded start');
}

// 4. A promotion on record for a different employer or a different title is not
//    this job's promotion, so it is not used.
{
  const S = employedSave({ monthsInRole: 24 });
  S.career.lastPromotion = { at: 2027 * 12 + 1, employer: 'Another Firm', title: 'Senior Architect' };
  assert.equal(tenureParts(S, S.career.job).inTitle, null);
  S.career.lastPromotion = { at: 2027 * 12 + 1, employer: 'Atelier Nile', title: 'Junior Architect' };
  assert.equal(tenureParts(S, S.career.job).inTitle, null);
}

// 5. A title start stored for a title the record no longer holds is stale and is
//    not printed as if it belonged to the current title.
{
  const S = employedSave({ monthsAtFirm: 40, titleSince: 2030 * 12, titleSinceTitle: 'Junior Architect' });
  assert.equal(tenureParts(S, S.career.job).inTitle, null);
}

// 6. The promotion path that resets the eligibility clock does not lose the firm
//    tenure: monthsInRole 0 with monthsAtFirm 106 still reads as the firm tenure.
{
  const S = employedSave({ monthsInRole: 0, monthsAtFirm: 106, titleSince: 2035 * 12 + 2, titleSinceTitle: 'Senior Architect' });
  const text = badgeText(S);
  assert.match(text, /8 years 10 months at the firm/);
  assert.match(text, /1 month as Senior Architect/);
}

// 7. The monthly tick keeps both counters and backfills an old save before it
//    increments, so a save that predates the field does not restart at 1.
{
  const S = employedSave({ monthsInRole: 106 });
  delete S.career.job.monthsAtFirm;
  tickCareerMonthly(S);
  assert.equal(S.career.job.monthsInRole, 107);
  assert.equal(S.career.job.monthsAtFirm, 107, 'backfilled from monthsInRole, then incremented');

  const T = employedSave({ monthsInRole: 3, monthsAtFirm: 106 });
  tickCareerMonthly(T);
  assert.equal(T.career.job.monthsInRole, 4);
  assert.equal(T.career.job.monthsAtFirm, 107, 'an existing firm tenure is not reset by the eligibility clock');
}

// 8. Rendering is read-only: the eligibility counter the promotion rules read is
//    untouched, and so is the title start.
{
  const S = employedSave({ monthsAtFirm: 106, titleSince: 2027 * 12 + 1, titleSinceTitle: 'Senior Architect' });
  const before = JSON.stringify(S.career.job);
  renderStaffBadgeHtml(S);
  assert.equal(JSON.stringify(S.career.job), before, 'the badge must not write to the job record');
}

console.log('the staff badge prints firm tenure and title tenure separately, reads old saves without guessing, and leaves the eligibility clock alone');
