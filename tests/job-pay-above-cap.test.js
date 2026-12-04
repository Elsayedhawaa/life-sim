/* Job pay above the old 2.25 cap. Level-0 base salaries in the career data run from 210,000 to 300,000 EGP for the tech family, but the pay multiplier
   was clamp(base0 / 90,000, 0.78, 2.25), so every track at or above 202,500 got 2.25 and, being tech-anchored (no sector or role factor), one identical
   gross: on the Egypt 2021 board seven unrelated cards read 9,461, on the 2014 board 4,200. The cap is now 4.1, above the highest level-0 ratio in the data outside aviation (ai_automation 4.0); aviation keeps 2.25, so each track reads its own base.
   Rule this test holds: on a board, two cards of tracks above the old cap share a gross only if their own level-0 base salaries are equal. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';
import { TECH_PAY_TRACKS } from '../src/systems/payShape.js';
import { V1_CAREER_TRACKS } from '../src/data/megaCareerEduMedical.js';

const base0 = Object.fromEntries(V1_CAREER_TRACKS.map((t) => [t.id, Number(t.levels?.[0]?.baseSalaryEGP) || 0]));
function board(year) {
  const S = createNewLifeState({ seed: 5, country: 'egy', birthYear: year - 22 });
  ensureExtendedState(S);
  S.player.age = 22; S.year = year; S.month = 6;
  S.education.stage = 'graduate'; S.education.degrees = ['bachelor'];
  S.career.employed = false; S.career.job = null; S.activeScene = null; S.sceneQueue = [];
  return listAvailableJobs(S);
}
for (const year of [2014, 2021]) {
  const above = board(year).filter((j) => base0[j.track] / 90000 > 2.25 && j.track !== 'aviation' && j.monthlyGross);
  assert.ok(above.length >= 5, year + ': the board carries the tracks above the old cap');
  const groups = {};
  for (const j of above) (groups[j.monthlyGross] ||= []).push(j);
  for (const [gross, cards] of Object.entries(groups)) {
    const bases = new Set(cards.map((c) => base0[c.track]));
    assert.equal(bases.size, 1, year + ': ' + cards.map((c) => c.track + ' (' + base0[c.track] + ')').join(', ') + ' share one gross ' + gross + ' with different base salaries');
  }
  /* inside the tech family (one pay shape, no sector factor) a higher base never pays less; across sectors the shape differs on purpose */
  const sorted = above.filter((j) => TECH_PAY_TRACKS.includes(j.track)).slice().sort((a, b) => base0[a.track] - base0[b.track]);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i].monthlyGross >= sorted[i - 1].monthlyGross, year + ': ' + sorted[i].track + ' pays less than ' + sorted[i - 1].track + ' on a higher base');
}
console.log('job-pay-above-cap ok');

/* Top rungs. The sourced Egyptian software and data pay bands (cvpromaker.com July 2026: senior 35,000-70,000 net locally, 60,000-105,000 at multinationals,
   local 90th percentile 75,000; paylab.com/eg: 80% earn 15,098-86,334 gross) already sit below these tracks' tops, so lifting level 0 to the job's own base
   must not lift a top: no top rung may read higher than it did before the change (old payMult 2.25 x top base / level-0 base). Inside a track the rungs
   must rise strictly; across tracks level 0 differs wherever the level-0 bases differ. KNOWN TIE, not fixed here: web_development and
   mobile_app_development end on one top rung (both grow 5.0x from different bases, 1,200,000 and 1,500,000; it was so before the change). */
import { getMergedCareerTracks } from '../src/systems/careerEducationEngine.js';
import { payShape } from '../src/systems/payShape.js';
import { eraSalary } from '../src/data/economy.js';
import { getCountry } from '../src/data/countries.js';
for (const country of ['egy', 'usa', 'gbr']) for (const year of [2026, 2021]) {
  const m = getMergedCareerTracks(year, country);
  const base = eraSalary(getCountry(country).annualSalaryTiers2026.entry, country, year);
  const gross = (id, i) => { const t = m[id]; return base / 12 * payShape(country, id, t.payMult, t.rungs[i].mult, t.industry); };
  const clipped = Object.keys(m).filter((id) => base0[id] / 90000 > 2.25 && id !== 'aviation' && !['medicine', 'dentistry'].includes(V1_CAREER_TRACKS.find((t) => t.id === id)?.requiresDegree));
  assert.ok(clipped.length >= 5, country + year + ': the clipped tracks are on the ladder');
  const lv = (id) => V1_CAREER_TRACKS.find((t) => t.id === id).levels;
  for (const id of clipped) {
    const n = m[id].rungs.length, L = lv(id);
    const oldTop = base / 12 * payShape(country, id, 2.25, L[n - 1].baseSalaryEGP / L[0].baseSalaryEGP, m[id].industry);
    assert.ok(gross(id, n - 1) <= oldTop * 1.001, country + ' ' + year + ': ' + id + ' top ' + Math.round(gross(id, n - 1)) + ' is higher than before the change, ' + Math.round(oldTop));
    for (let i = 1; i < n; i++) assert.ok(gross(id, i) > gross(id, i - 1), country + ' ' + year + ': ' + id + ' rung ' + i + ' does not rise');
  }
  const tech = clipped.filter((id) => TECH_PAY_TRACKS.includes(id));
  for (const a of tech) for (const b of tech) if (a < b && base0[a] !== base0[b]) assert.notEqual(Math.round(gross(a, 0)), Math.round(gross(b, 0)), country + year + ': ' + a + ' and ' + b + ' tie at level 0');
}
console.log('job-pay top rungs ok');
