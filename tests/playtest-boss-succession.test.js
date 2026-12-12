// Playtest 12 Dec 2026 (headless lives, 18 countries born 1990 plus
// era/wealth/gender variants): the same boss gave the annual review for
// up to 47 years (Canada, "Emma" x47) because a boss spawned at the
// player's age + 6 and nobody succeeded them when the NPC tick retired
// them at 70. A retired or dead manager now hands over to a successor
// of working age, and signs no more reviews or warnings.
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { createNewLifeState, ensureExtendedState, createPerson } = await import('../src/core/schema.js');
const { bossOf, ensureBossSuccession, buildCareerReviewScene, colleaguesOf } = await import('../src/systems/careerActions.js');
const { spawnManager, spawnWorkplaceCast } = await import('../src/systems/soulEngine.js');

function employed(country, age, year) {
  const s = createNewLifeState({ country, seed: 42, birthYear: year - age, familyTier: 'middle', gender: 'f' });
  ensureExtendedState(s);
  s.player.age = age; s.year = year; s.month = 6; s.pacing = 'monthly';
  s.career.employed = true;
  s.career.job = { id: 'j1', employer: 'Toronto Premier Group', title: 'Principal Specialist', track: 'engineering', monthlyGross: 9000, performance: 80, monthsInRole: 240 };
  return s;
}
function addBoss(s, age, career = {}) {
  const boss = createPerson(s, { age, role: 'boss', relationLabel: 'Manager at Toronto Premier Group', nationality: s.country, residenceCountry: s.country, jobTitle: 'Department Manager', employer: 'Toronto Premier Group', monthlyIncomeNative: 16000 });
  Object.assign(boss.career, career);
  s.people[boss.id] = boss; s.career.job.bossId = boss.id; s.relations.bossId = boss.id;
  return boss;
}

// A working-age boss stays; no successor, no journal noise.
{
  const s = employed('can', 45, 2035);
  const boss = addBoss(s, 52);
  assert.equal(ensureBossSuccession(s), null, 'working boss not replaced');
  assert.equal(bossOf(s).id, boss.id, 'bossOf reads the working boss');
}
// A boss the NPC tick retired is succeeded, and signs no review.
{
  const s = employed('can', 78, 2068);
  const old = addBoss(s, 84, { title: 'Retired', retiredYear: 2054 });
  assert.equal(bossOf(s), null, 'retired boss rates nobody');
  assert.equal(buildCareerReviewScene(s, { year: 2068, bossId: old.id, bossName: old.firstName, employer: 'Toronto Premier Group', jobId: 'j1', perf: 80, band: 'strong', steppedUp: 0 }), null, 'no review signed by a retired boss');
  const next = ensureBossSuccession(s);
  assert.ok(next && next.id !== old.id, 'successor spawned');
  assert.ok(next.age >= 35 && next.age <= 56, `successor is working age (${next.age}), not player+6`);
  assert.equal(s.career.job.bossId, next.id, 'job record points at the successor');
  assert.equal(s.relations.bossId, next.id, 'relations point at the successor');
  assert.match(old.relationLabel, /^Former manager at /, 'old boss kept as former manager');
  assert.ok(s.journal.some(e => /retired, and .* is your manager now/.test(e.text)), 'handover journalled');
  assert.equal(ensureBossSuccession(s), null, 'succession happens once');
  const scene = buildCareerReviewScene(s, { year: 2068, bossId: next.id, bossName: next.firstName, employer: 'Toronto Premier Group', jobId: 'j1', perf: 80, band: 'strong', steppedUp: 0 });
  assert.ok(scene && scene.title.includes(next.firstName), 'review now signed by the successor');
}
// A dead boss is succeeded too.
{
  const s = employed('egy', 50, 2040);
  const old = addBoss(s, 61); old.alive = false;
  const next = ensureBossSuccession(s);
  assert.ok(next && s.career.job.bossId === next.id, 'dead boss succeeded');
  assert.ok(s.journal.some(e => /took over as your manager/.test(e.text)), 'death handover journalled');
}
// Spawn ages: a manager or colleague for a 75-year-old player is of
// working age, never 81 or 80.
{
  const s = employed('gbr', 75, 2065);
  const boss = spawnManager(s, 'Toronto Premier Group', 'engineering', 9000);
  assert.ok(boss.age >= 35 && boss.age <= 56, `spawned manager ${boss.age}`);
  const { colleague } = spawnWorkplaceCast(s, 'Toronto Premier Group', 'engineering', 9000);
  assert.ok(colleague.age >= 21 && colleague.age <= 58, `spawned colleague ${colleague.age}`);
}
// Retired colleagues leave the at-work list.
{
  const s = employed('usa', 60, 2050);
  const c = createPerson(s, { age: 71, role: 'colleague', nationality: 'usa', residenceCountry: 'usa' });
  c.career.title = 'Retired'; c.career.retiredYear = 2049;
  s.people[c.id] = c; s.relations.colleagueIds = [c.id];
  assert.equal(colleaguesOf(s).length, 0, 'retired colleague not listed at work');
}
// Twelve years in post and the manager rotates, even if still working.
{
  const s = employed('fra', 55, 2045);
  const old = addBoss(s, 50);
  s.career.job.bossSinceYear = 2033;
  const next = ensureBossSuccession(s);
  assert.ok(next && next.id !== old.id, 'manager rotated after 12 years');
  assert.ok(s.journal.some(e => /moved to another team after 12 years/.test(e.text)), 'rotation journalled with tenure');
  assert.equal(s.career.job.bossSinceYear, 2045, 'successor tenure starts now');
}
console.log('playtest-boss-succession OK: retired/dead boss succeeded by a working-age manager, no review from a retired boss');
