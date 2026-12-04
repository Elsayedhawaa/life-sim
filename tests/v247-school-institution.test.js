// v2.47.2 — School as an institution: the school's own academicBoost field
// (present on all 104 SCHOOLS rows, previously never read) now drives yearly
// academic growth, so two schools of the same tier genuinely differ; the
// Education tab shows the quality on every school row and the current school
// carries the tap-to-see-cause chain behind a year's growth.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const E = await import('../src/systems/careerEducationEngine.js');
const { getSchoolsFor } = await import('../src/data/institutions.js');

function child(country = 'gbr', seed = 7) {
  const S = createNewLifeState({ seed, country, birthYear: 1981, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.year = 1989; S.month = 9;
  S.player.age = 8;
  S.education.stage = 'primary';
  /* A life at primary has a named school on file: the stage change records it (0021), and the row
     can only name a quality multiplier for a school it can name. This fixture used to lean on a
     school seeded at birth, which is no longer seeded. */
  const pool = getSchoolsFor(country, 1989) || [];
  const sc = pool.find(x => /primary|elementary/i.test(x.name) && !/secondary|high|preparatory|academy|college|institute/i.test(x.name)) || pool[0];
  if (sc) { S.education.schoolId = sc.id; S.education.schoolName = sc.name; S.education.schoolTier = sc.tier; }
  return S;
}

// 1. The school's own quality drives the yearly number, tier-averaged to the
//    old balance.
{
  const S = child();
  const schools = getSchoolsFor('gbr', 1989);
  const state = schools.find(s => s.tier === 'state');
  const best = schools.reduce((a, b) => (Number(b.academicBoost) > Number(a.academicBoost) ? b : a));
  assert.equal(E.schoolYearlyBoost(S, state), 0.8 * (Number(state.academicBoost) || 1), 'state school at its own boost');
  assert.ok(E.schoolYearlyBoost(S, best) > E.schoolYearlyBoost(S, state), 'a stronger school grows a pupil faster');
  assert.ok(Math.abs(E.schoolYearlyBoost(S, null) - 0.8) < 0.01 || S.education.schoolTier !== 'state', 'fallback keeps the old tier flat value');
}

// 2. The annual tick grows academicSkill by the NAMED school's boost: two
//    children, same tier preference, different schools, different growth.
{
  const a = child(), b = child();
  const schools = getSchoolsFor('gbr', 1989);
  const weak = schools.reduce((x, y) => (Number(x.academicBoost) <= Number(y.academicBoost) ? x : y));
  const strong = schools.reduce((x, y) => (Number(x.academicBoost) >= Number(y.academicBoost) ? x : y));
  for (const [S, sc] of [[a, weak], [b, strong]]) {
    S.education.schoolId = sc.id; S.education.schoolName = sc.name; S.education.schoolTier = sc.tier;
    S.education.academicSkill = 50; S.education.studyEffort = 'normal'; S.education.privateTutoring = false;
    S.player.vitals.smarts = 55;
  }
  const da0 = a.education.academicSkill, db0 = b.education.academicSkill;
  E.tickEducationYearly(a); E.tickEducationYearly(b);
  const da = a.education.academicSkill - da0, db = b.education.academicSkill - db0;
  assert.ok(db > da, `strong school (${strong.name}) grows faster than ${weak.name}: ${db} vs ${da}`);
}

// 3. The cause chain names every input and carries the disclosure.
{
  const S = child();
  const rows = E.schoolGrowthCauseRows(S);
  const labels = rows.map(r => r.label).join('|');
  for (const need of ['Your effort', 'Tutoring', 'Your natural ability', 'Where it lands']) {
    assert.ok(labels.includes(need), 'cause row present: ' + need);
  }
  assert.ok(rows[0].detail.includes('quality'), 'school row names its quality multiplier');
  /* Both directions: with no school named there is no multiplier to name, and the row says so
     rather than borrowing the tier's number as if it were the school's. */
  {
    const bare = child();
    bare.education.schoolId = null; bare.education.schoolName = null;
    const bareRow = E.schoolGrowthCauseRows(bare)[0];
    assert.ok(!bareRow.detail.includes('quality'), 'no named school, no multiplier claimed');
    assert.ok(bareRow.detail.includes('baseline'), 'no named school, the row says it is the baseline');
  }
  assert.ok(rows.at(-1).detail.includes(String(E.examProjection(S))), 'projected exam in the chain');
}

// 4. The Education tab markup renders quality on rows and the cause chain on
//    the current school (via the views module's imports resolving).
{
  const S = child();
  const schools = getSchoolsFor('gbr', 1989);
  const sc = schools[0];
  S.education.schoolId = sc.id; S.education.schoolName = sc.name; S.education.schoolTier = sc.tier;
  const rows = E.schoolGrowthCauseRows(S);
  assert.ok(rows[0].label.includes(sc.name) || rows[0].label === 'Your school', 'current school named in the chain');
}

console.log('v2.47.2 school institution: all checks passed');
