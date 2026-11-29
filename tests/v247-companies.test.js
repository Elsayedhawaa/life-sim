// v2.47 — Persistent employer companies: a job is a post at a firm that
// exists in the save. Roster builds deterministically, hiring links the job
// to the company, struggling firms warn and shed the player's role through
// the ordinary redundancy machinery, folded firms vanish from job searches
// and headhunter offers, and the Career tab can render the cause chain
// behind the firm's standing.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const C = await import('../src/systems/npcCompanies.js');
const { loadGameFromStorage, saveGameToStorage } = await import('../src/core/gameLoop.js');

function life(country = 'gbr', birthYear = 1965, seed = 11) {
  const S = createNewLifeState({ seed, country, birthYear, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1989; S.month = 6;
  S.player.age = S.year - S.player.birthYear;
  return S;
}
function employ(S, employer = null) {
  const co = employer ? C.findOrCreateCompany(S, employer, 'software') : C.rosterFor(S)[0];
  S.career.employed = true;
  S.career.job = {
    id: 'test_job_1', employer: co.name, title: 'Engineer', track: 'software',
    level: 1, monthlyGross: 2000, startYear: S.year, payIndexYear: S.year,
    monthsInRole: 12, performance: 70, workMode: 'normal', bossId: null,
    companyId: co.id
  };
  return co;
}

// 1. The roster builds for a country and is deterministic per name.
{
  const S = life();
  const roster = C.rosterFor(S, 'gbr');
  assert.ok(roster.length > 5, 'gbr roster has real firms');
  const a = roster.find(c => c.name === roster[0].name);
  const b = C.findOrCreateCompany(S, roster[0].name, roster[0].sector);
  assert.equal(a.id, b.id, 'same name resolves to the same company');
  for (const c of roster) {
    assert.ok(c.health >= 55 && c.health <= 79, 'seeded health in baseline band');
    assert.ok(c.headcount > 0 && c.sector, 'company carries size and sector');
  }
}

// 2. Hiring links the job to the company; companyOfJob resolves it.
{
  const S = life();
  const co = employ(S, 'Test Firm Ltd');
  assert.equal(S.career.job.companyId, co.id);
  assert.equal(C.companyOfJob(S).id, co.id);
}

// 3. Old saves without companyId get linked on load (migration).
{
  const S = life();
  employ(S, 'Legacy Employer plc');
  delete S.career.job.companyId;
  delete S.migrations;
  saveGameToStorage(S);
  const L = loadGameFromStorage();
  assert.ok(L.career.job.companyId, 'migration linked the saved job to a company');
  assert.equal(C.companyOfJob(L).name, 'Legacy Employer plc');
}

// 4. The family company post is not a roster firm.
{
  const S = life();
  S.career.employed = true;
  S.career.job = { id: 'family_company_post', employer: 'Family Co', title: 'Heir', monthsInRole: 6 };
  assert.equal(C.companyOfJob(S), null, 'family post stays out of the roster');
}

// 5. Health drifts with the world; a forced collapse folds the firm and
//    cuts the player's role through the normal redundancy path.
{
  const S = life();
  const co = employ(S, 'Doomed & Co');
  co.health = 10; co.monthsLow = 5; co.baselineHealth = 5; // conditions keep it under 18: one more bad month folds it
  C.tickCompaniesMonthly(S);
  assert.ok(co.dead, 'firm folded after six straight months below 18');
  assert.equal(co.deathYear, S.year);
  assert.equal(S.career.employed, false, 'the player lost the job when the firm folded');
  assert.ok((S.career.dismissedFrom || []).some(d => d.employer === 'Doomed & Co'), 'redundancy recorded against the firm');
}

// 6. A folded firm is filtered out of employer lists.
{
  const S = life();
  const roster = C.rosterFor(S, 'gbr');
  const victim = roster[0];
  victim.dead = true;
  const names = [victim.name, roster[1].name];
  const live = C.liveEmployerNames(S, 'gbr', names);
  assert.deepEqual(live, [roster[1].name], 'dead firm offers no jobs');
}

// 7. Warning fires once while the firm stays sour.
{
  const S = life();
  const co = employ(S, 'Wobbly Ltd');
  co.health = 40; co.baselineHealth = 30; // conditions keep it sour, so the warning band holds
  C.tickCompaniesMonthly(S);
  co.health = 40;
  C.tickCompaniesMonthly(S);
  const warnings = S.journal.filter(j => (j.text || '').includes('Trouble at Wobbly Ltd'));
  assert.equal(warnings.length, 1, 'one plain warning, not a monthly repeat');
}

// 8. The cause chain behind the standing renders with its rows and the
//    disclosure note.
{
  const S = life();
  employ(S, 'Explainable Ltd');
  const html = C.renderEmployerCompanyHtml(S);
  assert.ok(html.includes('What is behind this'), 'tap-to-see-cause present');
  assert.ok(html.includes('The firm itself'), 'baseline row');
  assert.ok(html.includes('Direction of travel'), 'drift row');
  assert.ok(html.includes('game number'), 'design disclosure present');
  assert.ok(!html.includes('Simulation'), 'stays in-world');
}

console.log('v2.47 companies: all checks passed');
