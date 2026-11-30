// v395: job card facts come from records, not hashes. Not fixture-bound: it sweeps countries, years and every listed job.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const E = await import('../src/systems/careerEducationEngine.js');
const { getPerformanceDashboard } = await import('../src/systems/careerMarket.js');
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/systems/careerEducationEngine.js', import.meta.url), 'utf8');
assert.ok(!/teamSize\s*=/.test(src) && !/directReports\s*=/.test(src), 'no invented team size or direct-report count in the engine');
let jobsSeen = 0, pilots = 0;
for (const [country, year] of [['usa', 2026], ['gbr', 1998], ['egy', 2010], ['deu', 2020], ['sau', 2015]]) {
  const S = createNewLifeState({ country, seed: 11, birthYear: year - 28 }); ensureExtendedState(S); S.year = year; S.player.age = 28;
  const jobs = E.listAvailableJobs(S);
  for (const j of jobs) {
    jobsSeen++;
    const d = E.describeJobOffer(S, j);
    const txt = JSON.stringify(d.requirements || d.reqs || d);
    assert.ok(!/Needs [A-Z]{4,}/.test(txt) && !/Degree in [A-Z]{4,}/.test(txt), 'degree names are sentence case: ' + j.track);
    const perk = (d.benefitChips || []).some(c => c.kind === 'perk' && /Staff flights/.test(c.value));
    assert.equal(perk, E.hasStaffTravel(j) || /aviation/.test((E.getMergedCareerTracks(year)[j.track] || {}).industry || ''), 'perk chip uses the engine condition: ' + j.track);
    if (/pilot|first officer/i.test(j.title) && /aviation/.test(j.track)) { pilots++; assert.ok(perk, 'a pilot job shows the staff flights perk: ' + j.title); }
  }
  // contract: team line carries only people on file
  const j0 = jobs[0];
  S.career.employed = true; S.career.job = { id: 'x', employer: j0.employer, title: j0.title, track: j0.track, level: 4, monthlyGross: j0.monthlyGross, hiredYear: year };
  ensureExtendedState(S);
  const ct = E.getJobContract(S);
  assert.ok(!('teamSize' in ct) && !('directReports' in ct), 'contract carries no invented team numbers');
  assert.equal(ct.colleagues, (S.relations.colleagueIds || []).filter(id => S.people[id]?.alive && S.people[id].role === 'colleague').length, 'colleagues are the people on file');
  const dash = getPerformanceDashboard(S);
  if (dash?.promo) { assert.ok(dash.promo.threshold === 150 && dash.promo.base >= 0, 'promotion bar is the fixed 150'); }
}
assert.ok(jobsSeen > 100, 'swept many jobs: ' + jobsSeen);
assert.equal(E.degreeLabel('cs'), 'computer science');
console.log('w405 ok (' + jobsSeen + ' jobs, ' + pilots + ' pilot jobs)');
