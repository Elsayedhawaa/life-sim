import assert from 'node:assert/strict';
const schema = await import('../src/core/schema.js');
const career = await import('../src/systems/careerEducationEngine.js');
const fortune = await import('../src/systems/familyFortune.js');
const world = await import('../src/systems/worldEvents.js');

// --- Scene repeat cap: identical scene presents at most three times,
// the third presentation escalates, the fourth expires with one journal line.
{
  const S = schema.createNewLifeState({ seed: 9, country: 'egy', birthYear: 1998 });
  schema.ensureExtendedState(S);
  const mk = () => ({ title: 'The same argument', text: 'Your brother asks for the same loan again.', recurring: true, choices: [{ label: 'Decide', effect: () => {} }] });
  assert.equal(schema.queueScene(S, mk()), true, 'first presentation queues');
  S.activeScene = null;
  assert.equal(schema.queueScene(S, mk()), true, 'second presentation queues');
  S.activeScene = null;
  assert.equal(schema.queueScene(S, mk()), true, 'third presentation queues');
  assert.ok(S.activeScene.text.includes('This has come up before and still needs an answer.'),
    'the third presentation carries the escalation line');
  S.activeScene = null;
  assert.equal(schema.queueScene(S, mk()), false, 'the fourth identical presentation is refused');
  const expiry = S.journal.filter(j => String(j.text || j).includes('came up again and again without being settled, so it was closed. Life moved on.'));
  assert.equal(expiry.length, 1, 'expiry writes exactly one journal line');
  assert.equal(schema.queueScene(S, mk()), false, 'the expired scene stays closed');
}

// --- Covid non-event: choosing "Carry on" journals no "changed no plans" line.
{
  const S = schema.createNewLifeState({ seed: 4, country: 'egy', birthYear: 1990 });
  schema.ensureExtendedState(S);
  S.player.age = 30; S.year = 2020; S.month = 3;
  world.tickWorldEvents(S);
  const scene = S.activeScene || (S.sceneQueue || [])[0];
  assert.ok(scene && /covid/i.test(scene.title), `the Covid scene fires in March 2020 (got ${scene && scene.title})`);
  const before = S.journal.length;
  const carryOn = scene.choices.find(c => c.label === 'Carry on');
  assert.ok(carryOn, 'the Covid scene offers "Carry on"');
  carryOn.effect(S);
  const added = S.journal.slice(before).map(j => String(j.text || j));
  assert.ok(!added.some(t => t.includes('you changed no plans')), 'carrying on journals no "changed no plans" line');
}

// --- Ultra-rich support is bounded: allowance, asks and trust all capped
// in months of standard rent (modelled caps), old funded money grandfathered.
{
  const S = schema.createNewLifeState({ seed: 5, country: 'egy', birthYear: 1998, familyTier: 'very_wealthy' });
  schema.ensureExtendedState(S);
  S.player.age = 16; S.year = 2014;
  fortune.ensureFamilyFortune(S);
  assert.equal(fortune.familyAllowanceMonthly(S), 15960, 'very-wealthy allowance is capped at 15,960 EGP a month (8 standard rents, modelled)');
  assert.equal(fortune.familyAllowanceMonthly(S), fortune.allowanceCapMonthly(S, 'very_wealthy'),
    'the allowance paid is exactly the modelled cap, not the uncapped inflow share');
  assert.equal(fortune.askCeiling(S), 119700, 'very-wealthy ask ceiling is capped at 119,700 EGP (60 standard rents, modelled)');
  assert.equal(fortune.askCeiling(S), fortune.askCapLocal(S, 'very_wealthy'), 'the ask ceiling is exactly the modelled cap');
  assert.equal(fortune.trustCapLocal(S, 'very_wealthy'), 4788000, 'very-wealthy trust funding is capped at 4,788,000 EGP (2400 standard rents, modelled)');
}

// --- Randomize weights: ultra-rich is rare. Siblings widen 0-5 on their own stream (sibling-distribution.test.js); explicit counts to 5 work.
{
  let ultra = 0;
  for (let seed = 1; seed <= 200; seed++) {
    if (schema.randomStartOptions(seed).wealthClass === 'ultra_rich') ultra++;
  }
  assert.equal(ultra, 11, `ultra-rich starts are 11 of 200 random lives, not about one in five`);
  const counts = {};
  for (let seed = 1; seed <= 60; seed++) {
    const S = schema.createNewLifeState({ seed, country: 'egy', birthYear: 1998 });
    const n = S.relations.siblingIds.length;
    assert.ok(n >= 0 && n <= 5, `sibling count ${n} stays within 0-5`);
    counts[n] = (counts[n] || 0) + 1;
  }
  assert.ok(counts[0] > 0 && counts[2] > 0, `seeded sibling counts spread across the widened range (${JSON.stringify(counts)})`);
  const five = schema.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1998, siblingCount: 5 });
  assert.equal(five.relations.siblingIds.length, 5, 'an explicitly chosen five-sibling family is created whole');
}

// --- Orphan start: a named guardian and guardian housing, never "parents".
{
  const S = schema.createNewLifeState({ seed: 7, country: 'egy', birthYear: 1998, familyStructure: 'orphan' });
  schema.ensureExtendedState(S);
  assert.equal(S.housing.mode, 'guardian', 'an orphan lives in guardian housing, not parents housing');
  assert.ok(S.relations.guardianId, 'an orphan has a guardian on record');
  const guardian = S.people[S.relations.guardianId];
  assert.ok(guardian && guardian.role === 'guardian', 'the guardian is a real person record');
  assert.ok(S.housing.currentHomeName.includes(guardian.firstName), `the home names the guardian: ${S.housing.currentHomeName}`);
  assert.ok(S.journal.some(j => String(j.text || j).includes(`your guardian ${guardian.firstName} raised you`)),
    'the birth journal names the guardian who raised you');
}

// --- Exam distribution: effort, tier and tutoring spread the scores;
// failure is reachable by coasting, the top by working with support.
{
  const run = (effort, tier, tutor, smarts) => {
    const S = schema.createNewLifeState({ seed: 11, country: 'egy', birthYear: 1998 });
    schema.ensureExtendedState(S);
    S.player.vitals.smarts = smarts;
    S.education.academicSkill = Math.round(30 + smarts * 0.35);
    S.education.studyEffort = effort; S.education.schoolTier = tier;
    for (let age = 6; age <= 18; age++) {
      S.player.age = age; S.year = 1998 + age;
      S.education.privateTutoring = tutor; S.education.tutorPaidYear = S.year;
      career.tickEducationYearly(S);
    }
    return S;
  };
  assert.equal(run('hard', 'international', true, 85).education.highSchoolScore, 98,
    'hard work, international school and tutoring reach 98');
  assert.equal(run('normal', 'state', false, 70).education.highSchoolScore, 74,
    'normal effort in a state school scores 74');
  const coasted = run('coasting', 'state', false, 55);
  assert.equal(coasted.education.highSchoolScore, 41, 'coasting through a state school scores 41');
  assert.equal(coasted.education.examFailed, true, 'coasting can fail the final exam');

  const scores = [];
  for (let seed = 1; seed <= 40; seed++) {
    const S = schema.createNewLifeState({ seed, country: 'egy', birthYear: 1998 });
    schema.ensureExtendedState(S);
    for (let age = 6; age <= 18; age++) { S.player.age = age; S.year = 1998 + age; career.tickEducationYearly(S); }
    scores.push(S.education.highSchoolScore);
  }
  scores.sort((a, b) => a - b);
  assert.equal(scores[20], 78, 'the median ordinary score is 78');
  assert.equal(scores.filter(x => x >= 84).length, 13, 'only 13 of 40 ordinary lives score 84 or more');
}

// --- Exam repeat: a failed graduate who is not at university resits at 19.
{
  const S = schema.createNewLifeState({ seed: 11, country: 'egy', birthYear: 1998 });
  schema.ensureExtendedState(S);
  S.player.age = 19; S.year = 2017;
  S.education.stage = 'graduated_high';
  S.education.examFailed = true;
  S.education.examAttempts = 1;
  S.education.highSchoolScore = 38;
  S.education.academicSkill = 70;
  S.education.studyEffort = 'hard';
  career.tickEducationYearly(S);
  assert.equal(S.education.examAttempts, 2, 'the failed graduate resits at 19, a second attempt');
  assert.ok(S.journal.some(j => /sat the leaving exam again/.test(String(j.text || j))), 'the resit is journalled in a whole sentence');
}

console.log('full-review-e scenes wealth exams ok');
