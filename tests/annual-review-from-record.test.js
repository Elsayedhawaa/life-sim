import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, recordJournal } from '../src/core/schema.js';
import { buildCareerReviewScene, careerReviewSnapshotFor } from '../src/systems/careerActions.js';
import { renderYearReviewHtml } from '../src/ui/views.js';

/* Annual reviews vary from the record: the work review leads with the
   year's most consequential fact, every answer is written to
   career.reviewHistory for next year's comparison, steady years stay out
   of the journal, and the year card covers the parts of life the year
   actually held instead of three lines from one corner of it. */

function fixture() {
  const s = createNewLifeState({ country: 'egy', seed: 5 });
  ensureExtendedState(s);
  const boss = Object.values(s.people).find(p => p.id !== 'player' && p.alive);
  s.year = 2015; s.player.age = 35; s.career.employed = true;
  s.career.job = { id: 'j1', employer: 'Acme', title: 'Senior Analyst', track: 'x', level: 1, monthlyGross: 9000, performance: 70, workMode: 'normal', monthsInRole: 36, monthsAtFirm: 36, bossId: boss.id, startYear: 2012 };
  return { s, boss };
}
const base = (boss, over = {}) => ({ year: 2015, bossId: boss.id, bossName: boss.firstName, employer: 'Acme', jobId: 'j1', title: 'Senior Analyst', perf: 70, band: 'solid but unremarkable', steppedUp: 1, tenureYears: 3, yearsAtFirm: 3, prevPerf: 68, prevYear: 2014, warnings: 0, workMode: 'normal', bossRespect: 55, leaveDays: 5, promoEligible: false, promoNextTitle: null, promoMissing: null, ...over });

/* Different records, different reviews — and never the old template. */
{
  const { s, boss } = fixture();
  const cases = {
    drop: base(boss, { perf: 58, band: 'below where it needs to be', prevPerf: 74 }),
    rise: base(boss, { perf: 88, band: 'outstanding', prevPerf: 70 }),
    plan: base(boss, { perf: 50, band: 'below where it needs to be', warnings: 2 }),
    eligible: base(boss, { perf: 80, band: 'strong', promoEligible: true, promoNextTitle: 'Team Lead' }),
    first: base(boss, { tenureYears: 1, yearsAtFirm: 1, prevPerf: null, steppedUp: 2 }),
    milestone: base(boss, { tenureYears: 10, yearsAtFirm: 10 }),
    stepped: base(boss, { steppedUp: 4 }),
    strained: base(boss, { bossRespect: 20 }),
    steady: base(boss)
  };
  const texts = {};
  for (const [kind, snap] of Object.entries(cases)) {
    const scene = buildCareerReviewScene(s, snap);
    assert.ok(scene, kind + ' scene builds');
    texts[kind] = scene.text;
    assert.ok(!scene.text.includes('Times you took on extra work'), kind + ': old template count gone');
    assert.ok(!scene.text.includes('Ask for feedback, check current promotion'), kind + ': old generic tail gone');
  }
  assert.equal(new Set(Object.values(texts)).size, Object.keys(cases).length, 'every record reads differently');
  assert.ok(texts.drop.includes("last year's 74%") && texts.drop.includes('16 points gone'), 'drop names both ratings: ' + texts.drop);
  assert.ok(texts.plan.includes('performance plan') && texts.plan.includes('Promotion is blocked'), 'plan states its consequence');
  assert.ok(texts.eligible.includes('Team Lead'), 'eligible names the open rung');
  assert.ok(texts.milestone.includes('10 years at Acme'), 'milestone names the tenure');
  assert.ok(texts.first.includes('first review at Acme'), 'first review knows it is first');
  const labels = k => buildCareerReviewScene(s, cases[k]).choices.map(c => c.label);
  assert.ok(labels('eligible').includes('Ask for the Team Lead seat now'), 'promotion choice names the seat');
  assert.notEqual(labels('drop')[0], labels('steady')[0], 'the reply label answers this year, not every year');
}

/* The snapshot is read off the record: extra work counts this year only,
   last year's rating comes from the written review history. */
{
  const { s, boss } = fixture();
  s.career.job.actionState = undefined;
  s.career.reviewHistory = [{ year: 2014, employer: 'Acme', perf: 74 }, { year: 2013, employer: 'Other Firm', perf: 90 }];
  const snap0 = careerReviewSnapshotFor(s); /* creates actionState */
  s.career.job.actionState.steppedUp = [
    { kind: 'cover', label: 'Covered a shift', year: 2013, month: 2 },
    { kind: 'cover', label: 'Covered a shift', year: 2014, month: 2 },
    { kind: 'cover', label: 'Covered a shift', year: 2015, month: 3 },
    { kind: 'project', label: 'Led a project', year: 2015, month: 6 }
  ];
  const snap = careerReviewSnapshotFor(s);
  assert.equal(snap.steppedUp, 2, 'extra work counted for this year only, not a lifetime total');
  assert.equal(snap.prevPerf, 74, 'previous rating is last year at this employer');
  assert.equal(snap.tenureYears, 3, 'tenure from months in role');
  assert.ok(snap0, 'snapshot builds before actionState exists');
  void boss;
}

/* Every answer is remembered; a steady repeat year stays out of the
   journal but still lands in the history next year compares against. */
{
  const { s, boss } = fixture();
  const y1 = buildCareerReviewScene(s, base(boss, { year: 2015 }));
  y1.choices[0].effect(s);
  assert.equal(s.career.reviewHistory.length, 1, 'feedback answer written to history');
  assert.equal(s.career.reviewHistory[0].perf, 70, 'history carries the rating');
  const journalAfterY1 = s.journal.length;
  const y2 = buildCareerReviewScene(s, base(boss, { year: 2016, prevPerf: 70, prevYear: 2015, tenureYears: 4, yearsAtFirm: 4 }));
  y2.choices[0].effect(s);
  assert.equal(s.journal.length, journalAfterY1, 'steady repeat year adds no journal line');
  assert.equal(s.career.reviewHistory.length, 2, 'but the year is still recorded');
  s.year = 2017;
  assert.equal(careerReviewSnapshotFor(s).prevPerf, 70, 'next snapshot compares against the recorded year');
  const y3 = buildCareerReviewScene(s, base(boss, { year: 2017, perf: 52, band: 'below where it needs to be', prevPerf: 70 }));
  y3.choices[2].effect(s);
  assert.equal(s.career.reviewHistory.at(-1).choice, 'pushback', 'pushback outcome written');
  assert.ok(['accepted', 'rejected'].includes(s.career.reviewHistory.at(-1).outcome), 'pushback result written');
  /* Staying eligible is one journal line, not one per year. */
  const elig = y => buildCareerReviewScene(s, base(boss, { year: y, perf: 80, band: 'strong', promoEligible: true, promoNextTitle: 'Team Lead' }));
  elig(2018).choices[0].effect(s);
  const afterElig = s.journal.length;
  elig(2019).choices[0].effect(s);
  elig(2020).choices[0].effect(s);
  assert.equal(s.journal.length, afterElig, 'repeat eligible years add no journal lines');
}

/* The year card covers the year: work cannot crowd out family and health,
   and where-you-stand is printed only for the year that just ended. */
{
  const s = createNewLifeState({ country: 'egy', seed: 6 });
  ensureExtendedState(s);
  s.year = 2011; s.player.age = 30;
  recordJournal(s, 'Your daughter was born.', 'family');
  recordJournal(s, 'You were in hospital for a week.', 'health');
  recordJournal(s, 'Career line one.', 'career');
  recordJournal(s, 'Career line two.', 'career');
  recordJournal(s, 'Career line three.', 'career');
  s.year = 2012;
  s.career.employed = true;
  s.career.job = { employer: 'Acme', title: 'Analyst', monthsAtFirm: 36, monthsInRole: 36 };
  s.player.vitals.health = 40;
  const card = renderYearReviewHtml(s, 2011);
  assert.ok(card.includes('Your daughter was born.'), 'family highlight kept');
  assert.ok(card.includes('You were in hospital for a week.'), 'health highlight kept');
  assert.equal((card.match(/Career line/g) || []).length, 1, 'one work line, not three');
  assert.equal((card.match(/year-review-line/g) || []).length, 3, 'still capped at three');
  assert.ok(card.includes('You go into 2012 as Analyst at Acme, 3 years there.'), 'standing names job and tenure');
  assert.ok(card.includes('Your health is poor going into it'), 'poor health flagged as a decision');
  const older = renderYearReviewHtml(s, 2010);
  assert.ok(!older.includes('You go into 2011 as Analyst'), 'no standing claim for an older queued year');
}

console.log('annual-review-from-record pass');
