import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { renderTheDeskHtml, renderWorkTabHtml } from '../src/ui/views.js';

/* W135 — The Desk: the Career tab's current job drawn as a desk. The
   nameplate carries role + firm, the wall carries promotion lines verbatim
   from the journal for THIS employer only, and an empty wall claims nothing. */
const mk = (employer = 'Nile Trading Co.') => {
  const s = createNewLifeState({ seed: 77, country: 'egy', birthYear: 1998, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 3; s.player.age = 32;
  s.journal = [];
  s.career.employed = true;
  s.career.yearsExperience = 6;
  s.career.job = {
    employer, title: 'Senior Analyst', track: 'finance', level: 3, monthlyGross: 42000,
    startYear: 2027, monthsInRole: 18, performance: 72, workMode: 'normal', bossId: null
  };
  return s;
};

// 1) nameplate carries the role and the firm; the desk replaces the heading
{
  const s = mk();
  const html = renderTheDeskHtml(s);
  assert.ok(html.includes('The Desk'), 'desk heading');
  assert.ok(html.includes('<h2 class="dsk-role">Senior Analyst</h2>'), 'nameplate role');
  assert.ok(html.includes('<span class="dsk-firm">Nile Trading Co.</span>'), 'nameplate firm');
  assert.ok(html.includes('dsk-scene'), 'drawn desk');
  assert.ok(!html.includes('dsk-wall'), 'no promotion on record -> no wall');
  const tab = renderWorkTabHtml(s, { workSub: 'jobs' });
  assert.ok(tab.includes('dsk-box'), 'desk is on the career tab');
  assert.equal((tab.match(/class="dsk-role"/g) || []).length, 1, 'one nameplate');
}

// 2) promotion lines for this employer print verbatim with their own year
{
  const s = mk();
  recordJournal(s, 'Promoted to Analyst at Nile Trading Co.! Monthly pay rose to 31,000 EGP.', 'milestone');
  recordJournal(s, 'Promoted to Senior Analyst at Nile Trading Co.! Monthly pay rose to 42,000 EGP.', 'milestone');
  const html = renderTheDeskHtml(s);
  assert.equal((html.match(/<figure class="dsk-plaque">/g) || []).length, 2, 'two plaques');
  assert.ok(html.includes('Promoted to Analyst at Nile Trading Co.! Monthly pay rose to 31,000 EGP.'), 'verbatim first line');
  assert.ok(html.includes('Promoted to Senior Analyst at Nile Trading Co.! Monthly pay rose to 42,000 EGP.'), 'verbatim second line');
  assert.ok(html.includes('<span class="dsk-plaque-year mono">2030</span>'), 'recorded year printed');
  assert.ok(html.includes('2 promotions on record at Nile Trading Co.'), 'counted from the record');
}

// 3) a promotion at a FORMER employer never lands on this desk
{
  const s = mk();
  recordJournal(s, 'Promoted to Senior Analyst at Nile Trading Co.! Monthly pay rose to 42,000 EGP.', 'milestone');
  recordJournal(s, 'Promoted to Team Lead at Cairo Logistics! Monthly pay rose to 55,000 EGP.', 'milestone');
  const html = renderTheDeskHtml(s);
  assert.equal((html.match(/<figure class="dsk-plaque">/g) || []).length, 1, 'only this employer');
  assert.ok(!html.includes('Cairo Logistics'), 'former employer line stays out');
}

// 4) journal evicted the line: no wall, and no claim the record cannot prove
{
  const s = mk();
  const html = renderTheDeskHtml(s);
  assert.ok(!html.includes('dsk-wall'), 'no wall');
  for (const claim of ['first rung', 'No promotion', 'no promotions', '0 promotions']) {
    assert.ok(!html.toLowerCase().includes(claim.toLowerCase()), `never claims: ${claim}`);
  }
}

// 5) no job -> no desk
{
  const s = mk();
  s.career.employed = false;
  s.career.job = null;
  assert.equal(renderTheDeskHtml(s), '', 'unemployed: no desk');
}

// 6) cap: six newest plaques, the older ones only counted
{
  const s = mk();
  for (let i = 1; i <= 8; i++) {
    recordJournal(s, `Promoted to Rung ${i} at Nile Trading Co.! Monthly pay rose to ${40000 + i * 1000} EGP.`, 'milestone');
  }
  const html = renderTheDeskHtml(s);
  assert.equal((html.match(/<figure class="dsk-plaque">/g) || []).length, 6, 'six plaques');
  assert.ok(html.includes('2 earlier promotions at Nile Trading Co. still on the journal record.'), 'older ones counted');
  assert.ok(html.includes('Promoted to Rung 8 at Nile Trading Co.!'), 'newest printed');
  assert.ok(!html.includes('Promoted to Rung 1 at Nile Trading Co.!'), 'oldest capped out');
}

console.log('w135 desk: 6 cases pass');
