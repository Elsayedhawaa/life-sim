import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { renderWorkTabHtml } from '../src/ui/views.js';

/* W370 — the Career tab opens on the section the player can actually use.
   Under 18 the Job Market section is one honest sentence pointing at
   Part-Time & Cash Gigs, so landing there made the whole tab look empty while
   real gigs sat one tap away. These checks pin the rule and its two edges:
   an adult still lands on the Job Market, an explicit tap always wins, and the
   Job Market keeps its gate sentence for anyone who taps back to it. */

const mk = (age) => {
  const s = createNewLifeState({ seed: 41, country: 'egy', birthYear: 2001, gender: 'm' });
  ensureExtendedState(s);
  s.year = 2030; s.month = 4; s.player.age = age; s.pacing = 'monthly';
  return s;
};

{
  const html = renderWorkTabHtml(mk(17), {});
  assert.match(html, /Part-Time Shifts & Student Gigs/, 'a minor lands on the gigs section');
  assert.ok(!html.includes('Full-time careers open at age 18'), 'the minor does not land on the gate sentence');
  assert.match(html, /class="subtab-pill active"[^>]*data-sub="gigs"/, 'the gigs tab is the marked one');
}

{
  const html = renderWorkTabHtml(mk(17), { workSub: 'jobs' });
  assert.ok(html.includes('Full-time careers open at age 18'), 'tapping back to Job Market still shows the honest gate');
  assert.match(html, /class="subtab-pill active"[^>]*data-sub="jobs"/, 'the Job Market tab is marked when it is chosen');
}

{
  const html = renderWorkTabHtml(mk(24), {});
  assert.ok(!html.includes('Full-time careers open at age 18'), 'an adult does not land on the minor gate');
  assert.match(html, /class="subtab-pill active"[^>]*data-sub="jobs"/, 'an adult still lands on the Job Market');
}

{
  const html = renderWorkTabHtml(mk(17), { workSub: 'ventures' });
  assert.match(html, /class="subtab-pill active"[^>]*data-sub="ventures"/, 'an explicit section choice always wins');
}

console.log('w370 work default section: ok');
