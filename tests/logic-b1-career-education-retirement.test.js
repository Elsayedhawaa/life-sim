/* Slice B1: career, education, retirement patterns.
   Firm tenure is one record (promotion does not reset service rights), the
   hire gate re-derives degree/experience/age from the player's record, a
   promotion interview cannot promote a different job, mentor/rival/offer
   from a previous employer do not follow the player, work templates match
   the track and era, repeatable choices have memory, enrolment carries the
   university's own country, and a parent returning from a lapsed funded
   retirement is working on every record that reads them. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  getJobContract, computeEndOfService, checkJobApplication, jobEligibility,
  listAvailableJobs, enrollInUniversity, applyToUniversity, retireFromCareer,
  setStudyEffort, setTrack
} from '../src/systems/careerEducationEngine.js';
import { yearsService, securitySummary, applyPromotion, peopleAtWork, takeOnWork, bossOf } from '../src/systems/careerActions.js';
import { promotionScoreParts, rivalPromotionTerm, acceptHeadhunterOffer, ensureCareerMarket } from '../src/systems/careerMarket.js';
import { assignCareerWork, resolveCareerWork } from '../src/systems/careerWork.js';
import { sameQualification, holdsDegree } from '../src/systems/qualifications.js';
import { universityCountry, monthlyUniversityTuition } from '../src/systems/educationFunding.js';
import { cancelParentRetirementSupport } from '../src/systems/parentRetirement.js';
import { getUniversitiesFor } from '../src/data/institutions.js';

function life(country, year, age, seed = 11) {
  const S = createNewLifeState({ country, seed });
  ensureExtendedState(S);
  S.year = year; S.month = 6; S.player.age = age; S.turn = 100;
  return S;
}
function employ(S, job) {
  S.career.employed = true;
  S.career.job = { employer: 'Firm A', title: 'Senior Physician', track: 'medicine', level: 2, monthlyGross: 50000, monthsInRole: 2, monthsAtFirm: 132, performance: 90, weeklyHours: 64, startYear: S.year - 11, ...job };
  return S.career.job;
}

/* --- Firm tenure: 11 years at the firm, 2 months since promotion --- */
{
  const S = life('egy', 2026, 40); employ(S);
  const contract = getJobContract(S);
  assert.equal(contract.yearsService, 11, 'contract reads firm tenure');
  assert.notEqual(contract.contractType, 'Permanent contract, on probation', 'promotion does not restart probation');
  assert.equal(yearsService(S), 11);
  assert.ok(securitySummary(S).severanceMonths > 0, 'severance survives promotion');
  const eos = computeEndOfService(S);
  assert.equal(eos.yrsServed, 11); assert.ok(eos.eligible && eos.amount > 0, 'end-of-service reads firm tenure');
}

/* --- One hire gate: card and check agree, offer flags are not proof --- */
{
  const S = life('egy', 2026, 69);
  S.education.degrees = []; S.career.trackExperience = {};
  const offer = { employer: 'X', title: 'Senior Software Engineer', track: 'software', level: 2, monthlyGross: 90000, reqDegrees: [], qualifiedByDegree: true, minExp: 0, ageMax: 70 };
  assert.equal(jobEligibility(S, offer).eligible, false, 'card closes the senior post');
  assert.equal(checkJobApplication(S, offer).ok, false, 'hire gate closes it too (age/degree/experience re-derived)');
  const young = life('egy', 2026, 30);
  young.education.degrees = ['cs']; young.career.trackExperience = { software: 0 };
  assert.equal(checkJobApplication(young, offer).ok, false, 'no track experience, no senior rung');
  young.career.trackExperience.software = 10;
  assert.equal(checkJobApplication(young, offer).ok, true, 'degree + experience opens it');
  const era = life('egy', 1975, 30);
  era.education.degrees = ['cs']; era.career.trackExperience = { ai_ml: 10 };
  assert.equal(checkJobApplication(era, { ...offer, track: 'ai_ml', level: 0 }).ok, false, 'a track that does not exist yet cannot be hired into');
}

/* --- Promotion interview: same job, bar still met, listen closes --- */
{
  const S = life('gbr', 2026, 35);
  employ(S, { employer: 'Firm A', title: 'Engineer', track: 'engineering', level: 1, monthlyGross: 4000, monthsInRole: 24, monthsAtFirm: 24, performance: 95 });
  S.career.trackExperience = { engineering: 6 };
  S.education.degrees = ['engineering'];
  const applied = applyPromotion(S);
  assert.ok(applied.ok, applied.msg);
  const scene = S.activeScene || S.sceneQueue[S.sceneQueue.length - 1];
  assert.ok(scene, 'interview scene queued');
  /* Change employer before answering: the old seat cannot promote the new job. */
  S.career.job = { ...S.career.job, employer: 'Firm B', level: 1, title: 'Engineer' };
  scene.choices[0].effect(S);
  assert.equal(S.career.job.level, 1, 'no promotion at the new employer from the old interview');
  assert.equal(S.career.job.employer, 'Firm B');
}

/* --- Mentor/rival/offer from a previous employer do not follow --- */
{
  const S = life('gbr', 2026, 35);
  employ(S, { employer: 'Firm B', title: 'Engineer', track: 'engineering', level: 1, monthlyGross: 4000, monthsInRole: 24, monthsAtFirm: 24, performance: 90 });
  const old = Object.values(S.people).find(p => p.alive && p.id !== 'player' && p.role !== 'father' && p.role !== 'mother');
  old.role = 'colleague'; old.career = { ...(old.career || {}), employer: 'Firm A', title: 'Senior Engineer' };
  S.relations.colleagueIds = [old.id];
  const m = ensureCareerMarket(S);
  m.mentor = { personId: old.id, employer: 'Firm A', sinceYear: 2024, adviceTurn: 0, introTurn: 0, introductions: 0 };
  m.rival = { personId: old.id, performance: 99, stance: 'competitor', sinceYear: 2024 };
  assert.equal(promotionScoreParts(S).mentorBonus, 0, 'old mentor gives no bonus at the new firm');
  assert.equal(rivalPromotionTerm(S), 0, 'old rival does not race for this seat');
  m.offer = { status: 'open', employer: 'Firm C', title: 'Senior Engineer', track: 'engineering', level: 2, monthlyGross: 6000, recruiterName: 'R', expiresTurn: S.turn + 3, fromEmployer: 'Firm A', fromTrack: 'engineering' };
  assert.equal(acceptHeadhunterOffer(S).ok, false, 'offer made for the previous job has lapsed');
  assert.equal(m.offer, null);
  /* Dead boss rates nobody. */
  S.career.job.bossId = old.id; old.alive = false;
  assert.equal(bossOf(S), null);
}

/* --- Work templates: track and era --- */
{
  const vet = life('gbr', 2026, 30);
  employ(vet, { employer: 'Clinic', title: 'Veterinary Surgeon', track: 'veterinary', level: 1, monthlyGross: 3000, monthsInRole: 12, monthsAtFirm: 12 });
  assert.ok(!/A&E|chest pain|fever/.test(assignCareerWork(vet).title + assignCareerWork(vet).detail), 'a vet is not handed a human A&E case');
  const old = life('egy', 1975, 30);
  employ(old, { employer: 'IBM Egypt', title: 'Systems Programmer', track: 'software', level: 1, monthlyGross: 100, monthsInRole: 12, monthsAtFirm: 12 });
  for (let i = 0; i < 4; i++) {
    old.career.currentWork = null;
    const w = assignCareerWork(old);
    assert.ok(!/checkout|search that times out/.test(w.title), `1975 work is not online checkout: ${w.title}`);
  }
  /* Work from a previous employer cannot be resolved at the new one. */
  const w = assignCareerWork(old);
  old.career.job = { ...old.career.job, employer: 'Other Firm' };
  assert.equal(resolveCareerWork(old, 'hard', { force: 'success' }).ok, false);
  assert.equal(old.career.currentWork, null);
}

/* --- Repeatable choices have memory --- */
{
  const S = life('gbr', 2026, 35);
  employ(S, { employer: 'Firm A', title: 'Engineer', track: 'engineering', level: 1, monthlyGross: 4000, monthsInRole: 24, monthsAtFirm: 24 });
  const boss = Object.values(S.people).find(p => p.alive && p.id !== 'player' && p.role !== 'father' && p.role !== 'mother');
  boss.role = 'manager'; S.career.job.bossId = boss.id;
  assert.ok(peopleAtWork(S, 'praise', boss.id).ok);
  assert.equal(peopleAtWork(S, 'praise', boss.id).ok, false, 'praise cannot be farmed weekly');
  assert.equal(takeOnWork(S, 'mentor').ok, false, 'no junior on record, no mentoring reward');
  const kid = life('egy', 2026, 16);
  kid.education.stage = 'high'; kid.education.studyEffort = 'normal';
  const smarts = kid.player.vitals.smarts, happy = kid.player.vitals.happiness;
  for (let i = 0; i < 5; i++) { setStudyEffort(kid, 'hard'); setStudyEffort(kid, 'coasting'); }
  assert.equal(kid.player.vitals.smarts, smarts, 'toggling effort farms no smarts');
  assert.equal(kid.player.vitals.happiness, happy, 'toggling effort farms no happiness');
}

/* --- Qualifications: whole word, qualifier breaks the field --- */
assert.equal(sameQualification('Medicine', 'medicine'), true);
assert.equal(sameQualification('business_finance', 'business'), true);
assert.equal(sameQualification('veterinary medicine', 'medicine'), false);
assert.equal(sameQualification('flawless', 'law'), false);
assert.equal(holdsDegree({ education: { degrees: ['veterinary'] } }, 'medicine'), false);

/* --- Enrolment: explicit country, one gate --- */
{
  const S = life('egy', 2026, 18);
  S.education.stage = 'graduated_high'; S.education.highSchoolScore = 95; S.money.cash = 1e7;
  const foreign = getUniversitiesFor('gbr', 2026)[0];
  assert.equal(enrollInUniversity(S, { ...foreign, country: undefined }, 'cs').ok, false, 'missing university country is refused, not read as Egypt');
  assert.equal(S.education.university, null);
  const young = life('egy', 2026, 15);
  young.education.stage = 'high';
  assert.equal(enrollInUniversity(young, getUniversitiesFor('egy', 2026)[0], 'cs').ok, false, 'no enrolment at 15');
  const ok = applyToUniversity(S, getUniversitiesFor('egy', 2026)[0].id, 'cs', 'self');
  assert.ok(ok.ok, ok.msg);
  assert.equal(S.education.university.country, 'egy');
  assert.equal(enrollInUniversity(S, foreign, 'business').ok, false, 'already enrolled');
  /* Legacy record missing country resolves from its catalogue id. */
  const legacy = life('egy', 2026, 20);
  legacy.education.university = { id: foreign.id, name: foreign.name, annualTuition: 12000, fundingSource: 'self', scholarshipPct: 0 };
  assert.equal(universityCountry(legacy, legacy.education.university), 'gbr');
  assert.ok(monthlyUniversityTuition(legacy) > 1000, 'foreign tuition converts, not priced as EGP');
}

/* --- Parent retirement: return to work clears every retired record --- */
{
  const S = life('egy', 2026, 35);
  const father = S.people[S.relations.fatherId];
  father.alive = true; father.age = 63;
  father.career = { title: 'Retired', monthlyIncomeNative: 5200, previousIncomeLocal: 10000, retiredYear: 2025, savingsLocal: 0,
    retirementSupport: { monthlyNative: 4800, country: 'egy', sinceYear: 2025, sinceMonth: 1, missed: 0, active: true, relied: true } };
  assert.ok(cancelParentRetirementSupport(S, father.id).ok);
  assert.equal(father.career.title, 'Part-time (out of retirement)');
  assert.equal(father.career.monthlyIncomeNative, 3500);
  assert.equal(father.career.retiredYear, undefined, 'working parent is not read as retired');
  assert.equal(father.career.retirementSupport.relied, false);
}

/* --- Playtest paths: fresh lives, several countries/eras --- */
for (const [country, year, age] of [['egy', 1970, 30], ['gbr', 1990, 30], ['usa', 2026, 30], ['deu', 2005, 30], ['uae', 2026, 30], ['jpn', 1985, 30]]) {
  const S = life(country, year, age, 7);
  S.education.stage = 'completed'; S.education.degrees = ['business'];
  const jobs = listAvailableJobs(S);
  assert.ok(jobs.length > 0, `${country} ${year}: board has jobs`);
  assert.ok(jobs.every(j => checkJobApplication(S, j).ok === jobEligibility(S, j).eligible || !j.qualifiedByDegree),
    `${country} ${year}: gate and card agree on qualified listings`);
}
{
  const S = life('gbr', 2026, 66);
  S.career.yearsExperience = 30; employ(S, { employer: 'Firm A', title: 'Engineer', track: 'engineering', level: 2, monthlyGross: 5000, monthsInRole: 120, monthsAtFirm: 120 });
  const r = retireFromCareer(S);
  assert.ok(r.ok, r.msg);
  assert.equal(S.career.retirementCountry, 'gbr');
  assert.ok(S.career.monthlyPension > 0);
  assert.equal(retireFromCareer(S).ok, false, 'no second retirement');
}

console.log('logic-b1 career/education/retirement patterns: ok');
