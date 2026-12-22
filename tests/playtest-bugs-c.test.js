/* Playtest bugs slice C: used-car lot, current study, empty shop categories,
   plain school wording, paid treatment, goals/legacy truth, toast layout. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
const store = new Map();
globalThis.localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(String(k), String(v)), removeItem: k => store.delete(k) };
globalThis.window = { addEventListener() {}, scrollTo() {} };
const { createNewLifeState, ensureExtendedState, buildStarterGoals } = await import('../src/core/schema.js');
const { usedListings } = await import('../src/systems/usedCars.js');
const ce = await import('../src/systems/careerEducationEngine.js');
const hd = await import('../src/systems/healthDirectorEngine.js');
const gf = await import('../src/systems/goalFacts.js');
const views = await import('../src/ui/views.js');

function life({ year = 2026, age = 24, seed = 7, country = 'egy' } = {}) {
  const S = createNewLifeState({ seed, country, birthYear: year - age, familyTier: 'poor', gender: 'm' });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age;
  return S;
}

/* Used lot: no hydrogen Mirai and no Bentley on a poor Egypt lot, in any
   month, and the lot still offers nine ordinary cars. */
{
  let seen = 0;
  for (let seed = 1; seed <= 12; seed++) for (let month = 1; month <= 12; month++) {
    const S = life({ seed }); S.month = month;
    const lot = usedListings(S);
    assert.equal(lot.length, 9, 'The used lot still offers nine cars.');
    for (const li of lot) {
      seen++;
      assert.ok(!/Mirai|Bentley/.test(li.label), `No hydrogen Mirai and no Bentley sits on the Egypt used lot, got ${li.label}.`);
      assert.ok((li.car.prestige || 0) < 9, `No flagship-prestige car sits on the ordinary lot, got ${li.label}.`);
    }
  }
  assert.ok(seen > 1000, 'The lot was sampled across many months.');
  const old = life({ year: 1997, age: 24 });
  assert.ok(usedListings(old).every(li => li.manufYear < 1997), 'Every used car in 1997 was built before 1997.');
}

/* Current study counts: a final-year computer science student is not told
   to go study computer science. */
{
  const S = life();
  S.education.university = { name: 'Cairo University', majorId: 'cs', majorLabel: 'Computer Science', yearInProgram: 4, totalYears: 4 };
  S.education.stage = 'university'; S.education.degrees = [];
  const rows = ce.describeJobRequirements(S, { track: 'mobile_app_development', reqDegrees: ['cs'], minExp: 0 });
  const skill = rows.find(r => r.label === 'Can write code');
  assert.equal(skill.met, true, 'A final-year computer science student can write code.');
  assert.equal(skill.reason, 'Your current study covers it: you are in the final year of computer science at Cairo University.');
  const degree = rows.find(r => r.label === 'Degree in computer science');
  assert.equal(degree.reason, 'You are in the final year of computer science at Cairo University. The degree is yours when you finish, and this post opens then.');
  assert.ok(!rows.some(r => /Study computer science/.test(r.reason)), 'No row tells him to study the subject he is finishing.');
  assert.equal(rows.filter(r => !r.met).length, 1, 'Only the unfinished degree itself is still open.');
}

/* Shop: the category row holds every category the shop has ever had, not
   only what is stocked this year. An emptied category keeps its tile and
   dropdown entry, marked is-empty, and a remembered pick of it opens on
   the empty shelf saying so. A category whose every item is still ahead
   of him is not shown at all. */
{
  const S = life({ year: 1970, age: 30 });
  const html = views.renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'electronics' });
  /* Weak12-d/15-c catalogue: a 35mm film camera is on sale in 1970,
     so Electronics is stocked (1 item), not an empty tile. The
     emptied-category tile is still pinned by Audio in 1997 below. */
  assert.match(html, /<button class="shop-category selected" data-action="shop-category" data-cat="electronics">/, 'Electronics keeps its tile, selected, with its 1970 camera on sale.');
  assert.ok(html.includes('<option value="electronics"'), 'Electronics keeps its dropdown entry.');
  assert.ok(/Electronics\s+1 item/.test(html.replace(/<[^>]+>/g, ' ')), 'The Electronics tile reads 1 item in 1970.');
  assert.ok(html.includes('Camera, 35mm film'), 'The remembered category opens on its shelf: the 35mm film camera.');
  assert.ok(!html.includes('Choose a category, or search, to see items.'), 'A remembered category does not fall back to the whole shop.');
  const all = views.renderLifestyleTabHtml(S, { lifeSub: 'shop', shopCat: 'all' });
  assert.ok(!all.includes('data-cat="tablet"'), 'A category whose every item is ahead of him is not shown.');
  assert.ok(all.includes('data-cat="electronics"'), 'Electronics is announced in 1970: its first item (35mm camera) exists.');
  const gone = views.renderLifestyleTabHtml(life({ year: 1997, age: 32 }), { lifeSub: 'shop', shopCat: 'watch' });
  assert.match(gone, /<button class="shop-category\s+is-empty" data-action="shop-category" data-cat="audio">/, 'A category that has been and gone stays in the row, marked is-empty, even when it is not picked.');
}

/* Timeline and school wording: plain rounded points, no decimal growth. */
{
  const S = life({ year: 2026, age: 14 });
  S.education.studyEffort = 'hard';
  const rows = ce.schoolGrowthCauseRows(S);
  const text = rows.map(r => `${r.label}: ${r.detail}`).join('\n');
  assert.ok(!/\+\d+\.\d+/.test(text), 'No school growth line prints a decimal like +0.96 a year.');
  assert.match(text, /Studying hard adds about 2 points a year/, 'Hard study reads in plain rounded points.');
  const edu = views.renderEducationTabHtml(S, {});
  assert.ok(!/about \+\d+\.\d+ a year/.test(edu), 'The school list prints no decimal growth figure.');
  assert.match(edu, /Adds about \d+ points? a year to a pupil's studies/, 'The school list reads in plain rounded points.');
}

/* Paid treatment treats: psoriasis seen by a private specialist is managed,
   the price is on the button before the tap, and a second visit does not
   start or charge a second treatment. */
{
  const S = life(); S.money.cash = 100000;
  S.medical.conditions = [{ id: 'psoriasis', label: 'Psoriasis', category: 'skin', severity: 'moderate', chronic: true, sinceYear: 2025, annualHealthHit: 2, annualHappinessHit: 5 }];
  const html = views.renderMedicalTabHtml(S, {});
  assert.match(html, /Private Specialist — [^·]*· [\d,]+ EGP/, 'The private specialist button names its price before the tap.');
  const cash0 = S.money.cash;
  const r = hd.visitHospitalCheckup(S, 'private');
  assert.equal(r.ok, true, 'The private visit goes ahead.');
  assert.ok(S.money.cash < cash0, 'The private visit charges once.');
  assert.equal(S.medical.conditions[0].managed, true, 'Psoriasis is managed after the paid visit, not left untreated.');
  assert.match(r.msg, /^Psoriasis is now managed under a treatment plan/, 'The result says the condition is managed.');
  const cabinet = views.renderMedicineCabinetHtml(S);
  assert.match(cabinet, /Managed/, 'The medicine cabinet reads Managed.');
  assert.ok(!cabinet.includes('Untreated'), 'The medicine cabinet no longer reads Untreated.');
  S.month = 7;
  const r2 = hd.visitHospitalCheckup(S, 'private');
  assert.match(r2.msg, /already managed/, 'A later visit says it is already managed instead of selling the same treatment again.');
}

/* Goals and legacy truth: a married man with no children has not finished
   the family-dynasty goal, whatever an old stamp latched, and the Legacy
   Score parts add up to the hundred they claim. */
{
  const S = life();
  S.ambition = 'family_dynasty'; S.goals = buildStarterGoals(S);
  S.relations.spouseIds = ['spouse1']; S.relations.childIds = [];
  S.housing.properties = [{ id: 'h1', name: 'Flat', country: 'egy', valueLocal: 1000000, valueYear: 2026 }];
  const amb = S.goals.find(g => g.id === 'g_ambition');
  amb.done = true; amb.doneYear = 2024;
  amb.latched = { married_or_widowed: 2024, has_child: 2024, honored_parents: 2024, owns_home: 2024 };
  assert.equal(gf.goalIsComplete(S, amb), false, 'No children means the raise-your-children goal is not finished.');
  const childStage = gf.goalStageProgress(S, amb).find(st => st.check === 'has_child');
  assert.notEqual(childStage.state, 'done', 'The Have a child step is not ticked for a man with no children.');
  gf.refreshGoalsProgress(S);
  assert.equal(amb.done, false, 'The unbacked done stamp is cleared on refresh.');
  const reasons = hd.legacyScoreReasons(S);
  const parts = reasons.reduce((a, r) => a + r.points, 0);
  assert.equal(parts, hd.computeLiveLegacyScore(S), 'The Legacy Score parts add up to the score itself.');
  const young = life(); young.education.degrees = ['cs'];
  assert.ok(hd.legacyScoreFor(young, 5) < 85, 'A 24-year-old with every goal finished is not near a perfect legacy.');
}

/* Toast and result card: dismissible, cleared on navigation, above the dock
   instead of over the decision choices, and the result card does not follow
   the player onto other tabs while a decision waits. */
{
  const main = fs.readFileSync('src/main.js', 'utf8');
  const css = fs.readFileSync('styles/main.css', 'utf8');
  assert.match(main, /data-action="dismiss-toast"/, 'The toast carries a close button.');
  assert.match(main, /if \(action === 'switch-tab'\) \{\s*\n\s*clearToast\(\)/, 'Switching tab clears the toast.');
  assert.match(main, /const turnCardHtml = \(S\.activeScene && uiState\.activeTab !== 'life'\) \? ''\s*\n\s*: uiState\.activeTab === 'life' \? renderTurnResultCardHtml\(S, uiState\)\s*\n\s*: renderTurnResultStripHtml\(S, uiState\);/, 'Four-lives repin: full result card only on Timeline, slim strip on other tabs, nothing while a decision waits off-Timeline.');
  assert.match(css, /\.toast-banner \{[^}]*bottom: calc\(96px/, 'The toast sits above the dock.');
  assert.ok(!/\.toast-banner \{[^}]*top: 14px/.test(css), 'The toast no longer sits over the top of the page.');
  assert.match(css, /\.toast-close \{[^}]*pointer-events: auto/, 'The toast close button takes taps.');
}

console.log('playtest-bugs-c: all assertions passed');
