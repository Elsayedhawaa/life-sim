/* Weak-area slice B (2026-12-19): country parity for ind/bra/aus/sgp/jpn,
   India mortality double-count fix, happiness from named causes, and
   promotion from printed evidence. Counts before this slice: each of the
   five held 5 schools (2 real-named), 4-6 hospitals (Singapore General
   Hospital twice), 22-28 employer-pool rows in 8-12 industries, and 3
   wedding venues with identical labels; Egypt held 15 schools, 9
   hospitals, 40 pool rows in 19 industries. */
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const inst = await import('../src/data/institutions.js');
const depth = await import('../src/data/countryDepth.js');
const mega = await import('../src/data/megaCareerEduMedical.js');
const { COUNTRIES } = await import('../src/data/countries.js');
const { getMarriageProfile } = await import('../src/data/visasAndMarriage.js');
const mort = await import('../src/systems/mortalityModel.js');
const ee = await import('../src/systems/economyEngine.js');
const { vitalCauseRows } = await import('../src/systems/causeChains.js');
const ca = await import('../src/systems/careerActions.js');
const cm = await import('../src/systems/careerMarket.js');
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');

const FIVE = ['ind', 'bra', 'aus', 'sgp', 'jpn'];

// 1. Parity counts, no duplicates, tiers and cities covered.
for (const c of FIVE) {
  const schools = inst.SCHOOLS[c];
  const hospitals = inst.HOSPITALS[c];
  assert.equal(schools.length, 15, `${c} schools 12 -> 15 weak19 thin parity (egy 15)`);
  assert.ok(hospitals.length >= 9, `${c} hospitals ${hospitals.length} >= 9 (egy 9)`);
  const dup = a => a.filter((x, i) => a.indexOf(x) !== i);
  assert.deepEqual(dup(schools.map(s => s.name + '|' + s.city)), [], `${c} no duplicate school`);
  assert.deepEqual(dup(hospitals.map(h => h.name + '|' + h.city)), [], `${c} no duplicate hospital`);
  assert.deepEqual([...new Set(schools.map(s => s.tier))].sort(),
    ['international', 'private', 'state'], `${c} all three school tiers`);
  const schoolCities = new Set(schools.map(s => s.city).filter(Boolean));
  for (const city of COUNTRIES[c].cities) {
    const covered = [...schoolCities].some(x => x === city || (c === 'ind' && city === 'Delhi NCR' && x === 'New Delhi'));
    assert.ok(covered, `${c} a named school in ${city}: ${[...schoolCities]}`);
  }
  const hospCities = new Set(hospitals.map(h => h.city).filter(Boolean));
  assert.ok(hospCities.size >= Math.min(3, COUNTRIES[c].cities.length), `${c} hospitals in ${hospCities.size} cities`);
  assert.ok(hospitals.some(h => h.sector === 'public') && hospitals.some(h => h.sector === 'private'),
    `${c} public and private hospitals`);
  // Tuition is local money, not one flat figure: a Japanese private school
  // cannot cost 20,000 yen a year.
  const priv = schools.filter(s => s.tier === 'private' && s.modelled);
  assert.ok(priv.length && priv.every(s => s.annualTuition2026 > 0), `${c} modelled private tuition priced`);
  if (c === 'jpn') assert.ok(priv.every(s => s.annualTuition2026 >= 500000), 'jpn tuition in yen scale');
  if (c === 'ind') assert.ok(priv.every(s => s.annualTuition2026 >= 50000), 'ind tuition in rupee scale');
  // Era gate: undated rows absent in 1960, present in 2026.
  const s1960 = inst.getSchoolsFor(c, 1960).map(s => s.name);
  for (const s of schools.filter(x => x.eraFrom === 1990)) assert.ok(!s1960.includes(s.name), `${c} ${s.name} era-gated`);
  // Employer pool: rows and industries at Egypt's level or better.
  const pool = [...mega.EXTRA_REAL_COMPANIES, ...depth.EXTRA_COMPANIES_E].filter(x => x.country === c);
  assert.ok(pool.length >= 40, `${c} employer pool ${pool.length} rows (egy 40)`);
  assert.ok(new Set(pool.map(x => x.industry)).size >= 19,
    `${c} employer industries ${new Set(pool.map(x => x.industry)).size} (egy 19)`);
}

// 2. Marriage/divorce depth: eleven priced venues, country-named; divorce
//    fields carry the country's own wait and modelled cost.
const labelSets = FIVE.map(c => getMarriageProfile(c).venues2026.map(v => v.label).join('|'));
assert.equal(new Set(labelSets).size, 5, 'venue labels differ by country');
for (const c of FIVE) {
  const p = getMarriageProfile(c);
  assert.equal(p.venues2026.length, 11, `${c} eleven venues`);
  assert.ok(p.venues2026.every(v => v.cost > 0 && v.label), `${c} venues priced and named`);
  assert.ok(p.divorce && p.divorce.process && p.divorce.assetSplit && p.divorce.custodyDefault,
    `${c} divorce process/asset/custody on the flat profile`);
  assert.ok(p.divorce.costEstimate2026 > 0, `${c} modelled divorce cost ${p.divorce.costEstimate2026}`);
}
assert.equal(getMarriageProfile('ind').divorce.waitingPeriodDays, 365, 'India mutual-consent year');
assert.equal(getMarriageProfile('aus').divorce.waitingPeriodDays, 365, 'Australia 12 months separation');
assert.equal(getMarriageProfile('bra').divorce.waitingPeriodDays, 0, 'Brazil direct divorce since 2010');
assert.ok(getMarriageProfile('ind').venues2026.some(v => /Mandap|Baraat/.test(v.label)), 'India venues read Indian');
assert.ok(getMarriageProfile('jpn').venues2026.some(v => /Shinto|Municipal/.test(v.label)), 'Japan venues read Japanese');
assert.ok(getMarriageProfile('bra').venues2026.some(v => /Cartório/.test(v.label)), 'Brazil venues read Brazilian');

// 3. Mortality: the baseline is all-cause, so a generic chronic condition
//    capped at the ordinary risk adds no second ordinary risk, a healthy
//    life dies at the baseline, and an untreated serious disease still
//    lifts the total far above it.
{
  const mk = (country, age, conds, health = 80) => ({
    seed: 1, year: 2026, country, gameOver: false,
    player: { age, gender: 'm', vitals: { health } },
    skills: { fitness: 50 }, medical: { conditions: conds },
  });
  const healthy = mort.annualDeathProbBreakdown(mk('ind', 45, []));
  assert.ok(Math.abs(healthy.total - healthy.baseline) < 1e-5,
    `healthy total ${healthy.total} equals baseline ${healthy.baseline}`);
  const arr = mort.annualDeathProbBreakdown(mk('ind', 45,
    [{ id: 'arrhythmia', label: 'Cardiac Arrhythmia', chronic: true, managed: false, sinceYear: 2020, deathRiskPerYear: 0.02 }]));
  assert.equal(arr.ranked[0].excess, 0, 'generic chronic capped at baseline adds no excess');
  assert.ok(Math.abs(arr.total - arr.baseline) < 1e-5, 'arrhythmia total stays at baseline');
  const cancer = mort.annualDeathProbBreakdown(mk('ind', 45,
    [{ id: 'lung_cancer', label: 'Lung Cancer', stage: 'IV', chronic: false, managed: false, treatmentStatus: 'untreated', sinceYear: 2020 }]));
  assert.ok(cancer.total > 0.4, `untreated stage IV lung cancer total ${cancer.total.toFixed(3)}`);
  const treated = mort.annualDeathProbBreakdown(mk('jpn', 50,
    [{ id: 'heart_disease', label: 'Coronary Heart Disease', stage: 'stable', chronic: false, managed: true, treatmentStatus: 'treated', sinceYear: 2020 }]));
  assert.ok(treated.ranked[0].excess < treated.ranked[0].p - treated.baseline,
    'Japan disease excess is care-scaled below the unscaled excess');
  const crit = mort.annualDeathProbBreakdown(mk('ind', 45, [], 2));
  assert.ok(Math.abs(crit.criticalExcess - (0.10 - crit.baseline)) < 1e-9,
    'critical health rolls only the excess over baseline');
}

// 4. Happiness from named causes: the rows sum to the resting level, and
//    standing states the old sum ignored move it.
function life(country = 'egy', age = 30, year = 2026) {
  const S = createNewLifeState({ seed: 7, country, birthYear: year - age, familyTier: 'middle', gender: 'f' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}
{
  const S = life();
  S.money.cash = 10000000; S.career.employed = false; S.career.job = null;
  assert.equal(ee.happinessRestingFor(S), 50, 'jobless, single, healthy rests at 50 (unchanged)');
  const { resting, rows } = ee.happinessCausesFor(S);
  assert.equal(rows.reduce((a, r) => a + r.points, 0), resting, 'cause rows sum to the resting level');

  const burdened = life();
  burdened.money.cash = 0; burdened.career.employed = false; burdened.career.job = null;
  burdened.career.unemployedMonths = 18;
  burdened.money.loans = [{ balance: 500000, inCollections: true }];
  burdened.housing.crowdingTier = 'heavy';
  burdened.player.vitals.stress = 90;
  burdened.medical.conditions = [{ id: 'heart_disease', label: 'Coronary Heart Disease', managed: false, treatmentStatus: 'untreated' }];
  const b = ee.happinessCausesFor(burdened);
  assert.ok(b.resting < 40, `burdened life rests at ${b.resting}, not the old flat 50`);
  for (const label of ['Long unemployment', 'Debt in collections', 'Crowded home', 'Sustained strain', 'Untreated illness']) {
    assert.ok(b.rows.some(r => r.label === label), `cause named: ${label}`);
  }
  assert.equal(b.rows.reduce((a, r) => a + r.points, 0), b.resting, 'burdened rows sum too');
  const causeRow = vitalCauseRows(burdened, 'happiness').find(r => r.label === 'Where it settles');
  assert.ok(causeRow && /settles toward about \d+%/.test(causeRow.detail) && /50 base/.test(causeRow.detail),
    'cause card prints the maths: ' + (causeRow && causeRow.detail));

  const lifted = life();
  lifted.money.cash = 10000000; lifted.career.employed = true;
  lifted.career.job = { monthlyGross: 5000 };
  lifted.housing.mode = 'owned';
  lifted.people.f1 = { id: 'f1', firstName: 'A', alive: true, rel: { affection: 85 } };
  lifted.people.f2 = { id: 'f2', firstName: 'B', alive: true, rel: { affection: 90 } };
  lifted.relations.friendIds = ['f1', 'f2'];
  assert.equal(ee.happinessRestingFor(lifted), 57, 'work +3, own home +2, close friends +2 over base 50');
}

// 5. Promotion evidence: quality/attendance/teamwork/manager-view maths,
//    visible wins count, dashboard and panel read the same sum.
{
  const S = life('deu');
  S.career.employed = true;
  S.career.job = {
    id: 'j1', track: 'automotive_ev', title: 'Specialist', employer: 'Porsche',
    monthlyGross: 5000, performance: 80,
    performanceParts: { quality: 85, attendance: 96, teamwork: 70, managerView: 75 },
    monthsInRole: 24, monthsAtFirm: 24, workMode: 'normal', level: 1, weeklyHours: 40,
  };
  const ev = ca.promotionEvidenceParts(S);
  assert.equal(ev.evidence, Math.round(85 * 0.45 + 96 * 0.15 + 70 * 0.15 + 75 * 0.25),
    'evidence = quality 45 + attendance 15 + teamwork 15 + manager view 25');
  S.career.workAchievements = [
    { id: 'a1', label: 'Shipped the thing', year: S.year, month: S.month },
    { id: 'a2', label: 'Old win', year: S.year - 5, month: 1 },
    { id: 'a3', label: 'Another win', year: S.year, month: Math.max(1, S.month - 2) },
  ];
  assert.deepEqual(ca.recentAchievements(S), { count: 2, bonus: 4 },
    'only the last two years of visible wins count, +2 each');
  const promo = cm.promotionScoreParts(S);
  assert.equal(promo.achievements, 2, 'dashboard counts the same wins');
  assert.equal(promo.achievementsBonus, 4, 'dashboard bonus matches the panel');
  assert.equal(promo.quality, 85, 'quality printed');
  assert.equal(promo.attendance, 96, 'attendance printed');
  const sum = promo.performance + promo.bossRespect + promo.steppedUpBonus + promo.achievementsBonus
    + promo.refBonus + promo.mentorBonus + promo.rivalTerm + promo.tenureBonus + promo.skillBonus;
  assert.equal(Math.round(promo.base), Math.round(sum), 'printed parts sum to the record score');
}

console.log('weak-b country parity + models OK: 5 countries at 15 schools/9-11 hospitals/47-52 employers, 11 named venues, mortality excess-only, happiness causes sum, promotion evidence printed');
