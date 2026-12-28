/* Plumbing extraction from remodel/logic-patterns (1338c675): one gate per
   decision, event-card contradiction check with named participants and
   choice memory, action row, Medical tab, deep links, waiting-on-decision
   list. Assertions adapted from logic-b1/b3 and remodel-logic-c/d, trimmed
   to the extracted hunks (country-law divorce/inheritance and illness cost
   without cover are separate branches and are not asserted here). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { checkJobApplication, jobEligibility, enrollInUniversity, applyToUniversity } from '../src/systems/careerEducationEngine.js';
import { applyPromotion } from '../src/systems/careerActions.js';
import { universityCountry, monthlyUniversityTuition } from '../src/systems/educationFunding.js';
import { getUniversitiesFor } from '../src/data/institutions.js';
import { applyGulfWorkChannel, permitRenewalQuote, renewCurrentPermit } from '../src/systems/visaMigrationEngine.js';
import { runDiagnosticTestOrMed } from '../src/systems/healthDirectorEngine.js';
import { sceneContradictions, restoreRandomLifeScene, noteRandomLifeEventFired } from '../src/systems/eventEngine.js';
import { restoreChildhoodScene } from '../src/systems/childhoodScenes.js';
import { buildWorldEventScene } from '../src/systems/worldEvents.js';
import { actionRowHtml } from '../src/ui/actionRow.js';
import * as v from '../src/ui/views.js';

function life(country, year, age, seed = 11) {
  const S = createNewLifeState({ country, seed });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.turn = 100;
  return S;
}

/* One hire gate: card and check agree, offer flags are not proof. */
{
  const S = life('egy', 2026, 69);
  S.education.degrees = []; S.career.trackExperience = {};
  const offer = { employer: 'X', title: 'Senior Software Engineer', track: 'software', level: 2, monthlyGross: 90000, reqDegrees: [], qualifiedByDegree: true, minExp: 0, ageMax: 70 };
  assert.equal(jobEligibility(S, offer).eligible, false, 'card closes the senior post');
  assert.equal(checkJobApplication(S, offer).ok, false, 'hire gate closes it too');
  const young = life('egy', 2026, 30);
  young.education.degrees = ['cs']; young.career.trackExperience = { software: 0 };
  assert.equal(checkJobApplication(young, offer).ok, false, 'no track experience, no senior rung');
  young.career.trackExperience.software = 10;
  assert.equal(checkJobApplication(young, offer).ok, true, 'degree + experience opens it');
  const era = life('egy', 1975, 30);
  era.education.degrees = ['cs']; era.career.trackExperience = { ai_ml: 10 };
  assert.equal(checkJobApplication(era, { ...offer, track: 'ai_ml', level: 0 }).ok, false, 'a track that does not exist yet cannot be hired into');
}

/* Promotion interview cannot promote a different job. */
{
  const S = life('gbr', 2026, 35);
  S.career.employed = true;
  S.career.job = { employer: 'Firm A', title: 'Engineer', track: 'engineering', level: 1, monthlyGross: 4000, monthsInRole: 24, performance: 95, weeklyHours: 40, startYear: 2024 };
  S.career.trackExperience = { engineering: 6 };
  S.education.degrees = ['engineering'];
  const applied = applyPromotion(S);
  assert.ok(applied.ok, applied.msg);
  const scene = S.activeScene || S.sceneQueue[S.sceneQueue.length - 1];
  assert.ok(scene, 'interview scene queued');
  S.career.job = { ...S.career.job, employer: 'Firm B' };
  scene.choices[0].effect(S);
  assert.equal(S.career.job.level, 1, 'no promotion at the new employer from the old interview');
  assert.equal(S.career.job.employer, 'Firm B');
}

/* Enrolment: explicit university country, one gate. */
{
  const S = life('egy', 2026, 18);
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 95; S.money.cash = 1e7;
  const foreign = getUniversitiesFor('gbr', 2026)[0];
  assert.equal(enrollInUniversity(S, { ...foreign, country: undefined }, 'cs').ok, false, 'missing university country is refused');
  assert.equal(S.education.university, null);
  const young = life('egy', 2026, 15);
  young.education.stage = 'high';
  assert.equal(enrollInUniversity(young, getUniversitiesFor('egy', 2026)[0], 'cs').ok, false, 'no enrolment at 15');
  const ok = applyToUniversity(S, getUniversitiesFor('egy', 2026)[0].id, 'cs', 'self');
  assert.ok(ok.ok, ok.msg);
  assert.equal(S.education.university.country, 'egy');
  assert.equal(enrollInUniversity(S, foreign, 'business').ok, false, 'already enrolled');
  const legacy = life('egy', 2026, 20);
  legacy.education.university = { id: foreign.id, name: foreign.name, annualTuition: 12000, fundingSource: 'self', scholarshipPct: 0 };
  assert.equal(universityCountry(legacy, legacy.education.university), 'gbr');
  assert.ok(monthlyUniversityTuition(legacy) > 1000, 'foreign tuition converts, not priced as EGP');
}

/* Permit renewal order + refusals before fees. */
{
  const S = life('uae', 2026, 45, 7);
  S.money.cash = 10000000;
  S.legal.citizenships = ['egy'];
  S.legal.residency = { kind: 'golden_visa', country: 'uae', permitName: '10-Year UAE Investor Golden Visa', expiresYear: 2026, expiresMonth: 8 };
  S.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  const q = permitRenewalQuote(S);
  assert.ok(q.ok, 'renewal opens before expiry');
  assert.equal(q.years, 10, 'golden visa renews for its own term');
  assert.ok(renewCurrentPermit(S).ok);
  assert.equal(S.legal.residency.expiresYear, 2036);

  const jobless = life('gbr', 2026, 45, 7);
  jobless.money.cash = 10000000;
  jobless.legal.citizenships = ['egy'];
  jobless.legal.residency = { kind: 'work_visa', country: 'gbr', permitName: 'UK Skilled Worker Visa', expiresYear: 2026, expiresMonth: 6 };
  jobless.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  jobless.career.employed = false; jobless.career.job = null;
  const cash = jobless.money.cash;
  assert.equal(renewCurrentPermit(jobless).refused, true);
  assert.equal(jobless.money.cash, cash, 'no-job refusal charges no fee');
  assert.equal(jobless.legal.residency.kind, 'grace_period');

  const doc = life('egy', 2026, 45, 7);
  doc.money.cash = 10000000; doc.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2033 }]; doc.education.degrees = ['medicine']; doc.career.yearsExperience = 5;
  if (doc.legal.military) doc.legal.military.travelPermitted = true;
  const docCash = doc.money.cash;
  const r = applyGulfWorkChannel(doc, 'sau', 'agency');
  assert.equal(r.ok, false);
  assert.match(r.msg, /SCFHS/);
  assert.equal(doc.money.cash, docCash, 'deterministic licence refusal takes no commission');

  const man = life('egy', 2026, 45, 7);
  man.player.gender = 'm'; man.money.cash = 100000;
  const manCash = man.money.cash;
  assert.equal(runDiagnosticTestOrMed(man, 'test', 'mammogram').ok, false, 'gender gate');
  assert.equal(man.money.cash, manCash, 'refused screening charges nothing');
}

/* Event-card contradiction check, named participants, choice memory. */
{
  const S = life('egy', 2023, 35, 41);
  S.money.cash = 200000; S.education.stage = 'completed'; S.education.degrees = ['business'];
  S.relations.spouseIds = []; S.relations.partnerId = null;
  S.relations.childIds = []; S.relations.friendIds = []; S.relations.siblingIds = [];
  S.career.employed = false; S.career.job = null; S.cars = [];
  S.housing.mode = 'owned';
  S.people[S.relations.motherId].alive = false;
  S.people[S.relations.fatherId].alive = false;
  const scene = (text) => ({ title: 'T', text, choices: [{ label: 'Ok' }] });
  for (const text of ['Your wife asks about money.', 'Your son needs shoes.', 'Your mother calls.',
    'Your father calls.', 'Your brother calls.', 'Your friend calls.', 'Your boss calls.',
    'Your car will not start.', 'Your landlord raises the rent.', 'Your job pays late.',
    'A named relative arrives. undefined']) {
    assert.ok(sceneContradictions(S, scene(text)).length > 0, `contradiction refused: ${text}`);
  }
  assert.equal(sceneContradictions(S, scene('Rain over the city.')).length, 0, 'plain scene passes');
}
{
  const S = life('egy', 2023, 35, 41);
  S.money.cash = 200000; S.education.stage = 'completed'; S.education.degrees = ['business'];
  const dad = S.people[S.relations.fatherId];
  const scene = restoreRandomLifeScene(S, { eventId: 'ev_family_dad_loan_request', eventBuildRngState: S.rngState });
  assert.ok(scene, 'dad loan scene builds with living dad');
  assert.ok(Object.values(scene.eventParticipantIds).includes(dad.id), 'named dad is a participant');
  noteRandomLifeEventFired(S, scene);
  const decline = scene.choices.findIndex(c => /decline|refuse|say no|cannot spare/i.test(c.label));
  assert.ok(decline >= 0, 'decline choice exists');
  scene.choices[decline].effect(S);
  assert.ok((dad.rel.memories || []).some(m => m.kind === 'refused_help'), 'dad remembers the refusal');
  assert.ok((dad.mind?.history || []).length >= 1, 'dad mind keeps the decision');
}

/* Egypt childhood keeps its texture; stat hints stay as they were. */
{
  const S = life('egy', 2023, 8, 41);
  S.city = 'Cairo';
  const nursery = restoreChildhoodScene(S, { key: 'childhood_nursery' });
  assert.ok(/Teta/.test(nursery.title + nursery.text), 'Egypt nursery keeps Teta');
  const summer = restoreChildhoodScene(S, { key: 'childhood_summer' });
  const summerText = summer.text + summer.choices.map(c => c.label).join(' ');
  assert.ok(/uncle/.test(summerText) && /call to prayer/.test(summerText), 'Egypt summer keeps uncle flat and call to prayer');
  const story = fs.readFileSync(new URL('../src/systems/storyLibrary.js', import.meta.url), 'utf8');
  assert.ok(/label:\s*'[^']*\(\+/.test(story), 'stat hints stay');
}

/* World-news card: one acknowledgement. */
{
  const S = life('egy', 2026, 35);
  const scene = buildWorldEventScene(S, { id: 'x', name: 'Test news' }, {});
  assert.equal(scene.choices.length, 1, 'one acknowledgement, no fake choice');
}

/* Action row, Medical tab, deep links, waiting-on-decision list. */
{
  const row = actionRowHtml({ title: '<b>Crime</b>', detailHtml: '<span>You would be caught</span>', action: 'commit-crime', id: 'a1', label: 'Go', disabled: true });
  assert.ok(row.includes('&lt;b&gt;') && row.includes('data-action="commit-crime" data-id="a1" disabled'), 'action row escapes title, keeps action contract');

  const mk = (country = 'egy', age = 30) => {
    const s = createNewLifeState({ country, seed: 77, birthYear: 2026 - age });
    ensureExtendedState(s); s.player.age = age; s.year = 2026; s.money.cash = 10000000;
    return s;
  };
  const nav = v.renderNavTabsHtml(mk(), 'life');
  const tabs = [...nav.matchAll(/data-action="switch-tab" data-tab="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(tabs, ['life', 'education', 'people', 'work', 'realestate', 'finance', 'medical', 'lifestyle', 'world']);
  const kid = [...v.renderNavTabsHtml(mk('egy', 8), 'life').matchAll(/data-tab="([^"]+)"/g)].map(m => m[1]);
  assert.ok(kid.includes('medical') && !kid.includes('work') && !kid.includes('finance'), 'child: Medical reachable, no Career/Finance');

  const lifeHtml = v.renderLifestyleTabHtml(mk(), {});
  assert.ok(!/data-sub="(medical|legal)"/.test(lifeHtml), 'Lifestyle pills carry no medical/legal');
  assert.ok(v.renderLifestyleTabHtml(mk(), { lifeSub: 'medical' }).includes('Doctors and hospitals'), 'legacy medical deep link renders');
  assert.ok(v.renderLifestyleTabHtml(mk(), { lifeSub: 'legal' }).includes('Courts and the law'), 'legacy legal deep link renders');

  const med = v.renderMedicalTabHtml(mk());
  assert.ok(med.includes('Doctors and hospitals') && med.includes('data-action="visit-hospital"'), 'Medical tab content');
  assert.ok(!med.includes('subtab-pill') && !med.includes('Hit the Gym') && !med.includes('Go for a Run'), 'Medical tab: no pill strip, no duplicate habits');

  const world = v.renderWorldTabHtml(mk(), { worldSub: 'legal' });
  assert.ok(world.includes('Courts and the law') && world.includes('data-action="commit-crime"'), 'courts under Passport');
  assert.ok(/class="item-row" style="flex-wrap:wrap"><div class="item-row-main" style="min-width:180px;flex:1"><strong>[^<]+<\/strong><span>You would be caught/.test(world), 'crime rows use the shared action row');

  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(main.includes('renderMedicalTabHtml') && main.includes("activeTab === 'medical'"), 'main renders Medical tab');
  assert.ok(main.includes('btn.dataset.sub') && main.includes("world: 'worldSub'"), 'main honours data-sub deep links');

  const waiting = mk();
  waiting.legal.cases = [{ status: 'charged', charge: 'Theft', year: 2026 }]; /* weak23 residual normalisation drops a bare case with no charge */
  waiting.medical.conditions = [{ id: 'x', label: 'X' }];
  const home = v.renderLifeTabHtml(waiting, {});
  assert.ok(home.includes('A charge is waiting on your decision'), 'waiting list names the charge');
  assert.ok(home.includes('data-tab="world" data-sub="legal"'), 'waiting charge deep-links to courts');
  assert.ok(home.includes('on your medical record') && home.includes('data-tab="medical"'), 'waiting list names conditions, links to Medical');
}

console.log('remodel logic plumbing: ok');
