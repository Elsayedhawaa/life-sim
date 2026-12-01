import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderStaffBadgeHtml } from '../src/systems/careerWork.js';

/* W361 — The Staff Badge: the Career tab opens with the badge the job issued.
   Every line comes from the career record (employer, title, start year, months
   in role); no employee number or department is printed because the game has
   none, and an unemployed life gets no badge. */
const mk = () => {
  const s = createNewLifeState({ seed: 91, country: 'egy', birthYear: 1990, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = 40;
  s.player.fullName = 'Youssef Hawaa';
  s.career.employed = true;
  s.career.job = {
    id: 'job_bank_teller', employer: 'Commercial International Bank', title: 'Bank Teller',
    employmentFraction: 1, track: 'banking', level: 2, monthlyGross: 14500,
    startYear: 2027, payIndexYear: 2030, monthsInRole: 38, performance: 68, workMode: 'normal', bossId: null
  };
  return s;
};

{
  const html = renderStaffBadgeHtml(mk());
  assert.match(html, /Youssef Hawaa/);
  assert.match(html, /Staff since 2027/);
  /* v460: the counter this line used to call "in the role" is the eligibility
     clock, not the time in the seat, so the badge says "at the firm" now. The
     split with the desk still holds: no standalone title or employer line. */
  assert.match(html, /3 years 2 months at the firm/);
  // v361: the Desk nameplate owns the role and the firm; the badge must not
  // print them again on the same screen.
  assert.ok(!/Bank Teller/.test(html), 'badge must not repeat the job title the desk plate shows');
  assert.ok(!/Commercial International Bank/.test(html), 'badge must not repeat the employer the desk plate shows');
  assert.ok(!/Employee\s*(No|Number|ID)|Badge\s*#/i.test(html), 'badge must not invent an employee number');
  assert.match(html, /stf-bars[^>]*aria-hidden="true"/, 'the barcode motif must stay decorative');
}

{
  const s = mk();
  s.career.job.monthsInRole = 0;
  assert.match(renderStaffBadgeHtml(s), /less than a month/);
}

{
  const s = mk();
  s.career.job.monthsInRole = 7;
  assert.match(renderStaffBadgeHtml(s), /7 months at the firm/);
}

{
  const s = mk();
  delete s.career.job.startYear;
  assert.match(renderStaffBadgeHtml(s), /Start year not recorded/);
}

{
  const s = mk();
  s.career.employed = false;
  assert.equal(renderStaffBadgeHtml(s), '', 'no badge for an unemployed life');
  const s2 = mk();
  s2.career.job = null;
  assert.equal(renderStaffBadgeHtml(s2), '', 'no badge without a job record');
}
