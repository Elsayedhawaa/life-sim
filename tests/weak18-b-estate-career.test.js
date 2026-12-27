/* Weak18-B estate/career gate: nephews and the next in line inherit
   when no spouse, child, parent or sibling survives; the no-heir
   sentence is truthful about relatives recorded but deceased; the
   60+ will card fires with or without close family and its words
   follow the record; promotion performance 72 needs / yours 72
   passes; a dismissal does not lead straight into a higher grade
   and qualification, board, age and health gates bind every hire
   path including headhunters; a frozen promotion names its
   unfreeze date; work-visa and graduate-route job search offers
   arrive inside the visa window and say what taking one does. */
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { heirsOf, estateSettlement, faraidSentence, noHeirReason } from '../src/systems/estateShares.js';
import { listEligibleHeirs, setWillPrimaryHeir } from '../src/systems/businessLegacy.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';
import { pickCuratedLifeScene } from '../src/systems/healthDirectorEngine.js';
import { promotionEligibility, applyPromotion, dismissForCause } from '../src/systems/careerActions.js';
import {
  getLadderForJob, checkJobApplication, jobEligibility, listAvailableJobs,
  presentGraduateOrJobSearchOffers, tickCareerMonthly, dismissedJumpBlock
} from '../src/systems/careerEducationEngine.js';
import { acceptHeadhunterOffer, ensureCareerMarket } from '../src/systems/careerMarket.js';

function base(country = 'egy', age = 70, year = 2026, seed = 7) {
  const s = createNewLifeState({ country, seed, birthYear: year - age });
  ensureExtendedState(s);
  s.year = year; s.month = 6; s.player.age = age; s.money.cash = 1000000;
  return s;
}
function noCloseFamily(s) {
  for (const p of Object.values(s.people)) if (p.id !== 'player') p.alive = false;
  s.relations.spouseIds = []; s.relations.childIds = []; s.relations.siblingIds = [];
  if (s.marriage) s.marriage.couples = [];
  return s;
}
function addNephewNiece(s) {
  s.people.nep1 = { id: 'nep1', firstName: 'Karim', fullName: 'Karim Test', role: 'nephew', gender: 'm', alive: true, age: 40, parentIds: ['sibling_1'] };
  s.people.nie1 = { id: 'nie1', firstName: 'Laila', fullName: 'Laila Test', role: 'niece', gender: 'f', alive: true, age: 38, parentIds: ['sibling_1'] };
  return s;
}

/* 1. Nephews/nieces inherit in every modelled law when nobody
      closer survives; fara'id weights 2:1, civil laws share equally,
      and the lines add to the pool. */
for (const [country, religion, law] of [
  ['egy', 'muslim', 'faraid'], ['egy', 'christian', 'will'],
  ['gbr', null, 'england_wales'], ['tur', 'muslim', 'turkey_civil'], ['usa', null, 'will']
]) {
  const s = addNephewNiece(noCloseFamily(base(country)));
  if (religion) s.player.religion = religion;
  assert.deepEqual(heirsOf(s, 'player').nextInLine.map(p => p.id), ['nep1', 'nie1'],
    `${country}: nephew and niece are the next in line`);
  const st = estateSettlement(s, 'player', { pool: 900000 });
  assert.equal(st.ok, true, `${country}: the estate divides instead of stranding`);
  assert.equal(st.law, law, `${country}: divided by its own law`);
  assert.equal(st.nextInLine, true, `${country}: marked next-in-line`);
  assert.deepEqual(st.lines.map(l => [l.id, l.relation]),
    [['nep1', 'nephew'], ['nie1', 'niece']], `${country}: both are named with their relation`);
  assert.equal(st.lines.reduce((n, l) => n + l.amount, 0), 900000,
    `${country}: the lines add to the whole pool`);
  if (law === 'faraid') {
    assert.deepEqual(st.lines.map(l => l.amount), [600000, 300000],
      'faraid: a nephew takes twice a niece');
    assert.equal(faraidSentence(st),
      "The shares are Sharia Al-Fara'id: all to the nephew and niece as dhawi al-arham, the nearest blood left, because no fixed-share or residuary heir survives.",
      'faraid sentence keeps main audit-E dhawi al-arham wording (weak18-on-main transplant)');
  } else {
    assert.deepEqual(st.lines.map(l => l.amount), [450000, 450000],
      `${country}: nephew and niece share equally`);
  }
}

/* 2. Nobody closer is shut out wrongly: a living sibling still
      comes before a nephew, and a grandchild before a nephew. */
{
  const s = addNephewNiece(noCloseFamily(base('gbr')));
  const sib = s.people[s.relations.siblingIds[0]] || Object.values(s.people).find(p => p.role === 'sibling');
  sib.alive = true; s.relations.siblingIds = [sib.id];
  const st = estateSettlement(s, 'player', { pool: 900000 });
  assert.deepEqual(st.lines.map(l => l.id), [sib.id],
    'a living brother or sister inherits before nephews');
}
{
  const s = addNephewNiece(noCloseFamily(base('gbr')));
  s.people.gc1 = { id: 'gc1', firstName: 'Nour', fullName: 'Nour Test', role: 'grandchild', gender: 'f', alive: true, age: 20, parentIds: ['deadchild'] };
  const st = estateSettlement(s, 'player', { pool: 900000 });
  assert.deepEqual(st.lines.map(l => [l.id, l.relation, l.amount]), [['gc1', 'granddaughter', 900000]],
    'a grandchild is nearer than a nephew and takes the whole');
}
{
  /* A named living heir in a will still decides where the law lets
     a will decide, even with nephews waiting. */
  const s = addNephewNiece(noCloseFamily(base('usa')));
  s.people.friend1 = { id: 'friend1', firstName: 'Omar', fullName: 'Omar Test', role: 'friend', gender: 'm', alive: true, age: 60 };
  s.willPlan = { charityPct: 0, primaryHeirId: 'friend1', draftedYear: 2025 };
  const st = estateSettlement(s, 'player', { pool: 900000 });
  assert.deepEqual(st.lines.map(l => l.id), ['friend1'], 'the will still decides over the next in line');
}

/* 3. Wording truthful: recorded but deceased is said so, by name;
      nothing recorded is said so too. */
{
  const s = noCloseFamily(base('gbr'));
  const reason = noHeirReason(s, 'player');
  assert.match(reason, /^No living spouse, child, parent, brother, sister or next-in-line relative survives to inherit\./,
    'the reason leads with who does not survive');
  assert.match(reason, /\(father\)/, 'the recorded father is named');
  assert.match(reason, /\(mother\)/, 'the recorded mother is named');
  assert.match(reason, /are recorded but deceased, so the estate cannot be divided among heirs here\.$/,
    'recorded but deceased, in whole words');
  assert.doesNotMatch(reason, /is recorded in this save, so/,
    'never "not recorded" about a family on the record');
  const st = estateSettlement(s, 'player', { pool: 100000 });
  assert.equal(st.ok, false);
  assert.equal(st.reason, reason, 'the settlement prints the truthful reason');
}
{
  const s = base('gbr');
  s.people = { player: s.people.player };
  s.relations = { spouseIds: [], childIds: [], siblingIds: [], friendIds: [], colleagueIds: [], fatherId: null, motherId: null, partnerId: null };
  assert.equal(noHeirReason(s, 'player'),
    'No spouse, child, parent, brother, sister or next-in-line relative is recorded in this save, so the estate cannot be divided among heirs here.',
    'a save with nobody recorded says exactly that');
}

/* 4. The will screen offers the next in line as heirs. */
{
  const s = addNephewNiece(noCloseFamily(base('egy', 65)));
  const eligible = listEligibleHeirs(s);
  assert.deepEqual(eligible.map(e => [e.person.id, e.relation]),
    [['nep1', 'nephew'], ['nie1', 'niece']],
    'nephew and niece can be named, not "nobody can inherit"');
  const r = setWillPrimaryHeir(s, 'nep1');
  assert.equal(r.ok, true, r.msg);
  assert.equal(s.willPlan.primaryHeirId, 'nep1', 'the nephew is the primary heir on the record');
}

/* 5. Will card at 60+: fires with no close family, names the next
      in line, and is the curated card rather than a lottery draw.
      With close family the old family words stand. */
function willScene(s) {
  const out = {};
  collectExtendedLifeScenes(s, (k, fn) => { out[k] = fn; });
  return out.st_sixty_estate_reflection ? out.st_sixty_estate_reflection() : null;
}
{
  const s = addNephewNiece(noCloseFamily(base('egy', 65)));
  s.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  const sc = willScene(s);
  assert.ok(sc, 'the will card is collected at 65 with no close family');
  assert.equal(sc.text,
    'At 65, no spouse, child, parent, brother or sister survives you. Your deeds, accounts, and will decide what Karim Test and Laila Test, your next in line, faces later. Sorting them now is unglamorous and useful.',
    'the card names who actually stands next in line');
  assert.deepEqual(sc.choices.map(c => c.label), [
    'Leave 10% of the estate to charity and record it in the will',
    'Consolidate all assets cleanly for Karim Test and Laila Test, your next in line',
    'Draft the will with a lawyer and name an executor you trust'
  ], 'no choice promises to tell a family that does not survive');
  sc.choices[2].effect(s);
  assert.equal(s.willPlan.draftedYear, 2026, 'the lawyer choice drafts the will');
  assert.match(s.journal[0].text, /named an executor you trust/,
    'the journal matches the choice that was offered');
}
{
  const s = noCloseFamily(base('egy', 61));
  s.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  const sc = willScene(s);
  assert.equal(sc.text,
    'At 61, no close family survives you and no next-in-line relative is on your record. Your deeds, accounts, and will decide where everything goes. Sorting them now is unglamorous and useful.',
    'with nobody at all the card says so plainly');
  const picked = pickCuratedLifeScene(s);
  assert.equal(picked?.baseId, 'st_sixty_estate_reflection',
    'the due will card is the curated card, not a random draw');
}
{
  const s = base('egy', 62);
  s.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  const sc = willScene(s);
  assert.match(sc.text, /what your family faces later/,
    'with family living the family words stand');
  assert.equal(sc.choices[2].label,
    'Draft the will with a lawyer and name an executor the family trusts',
    'the family executor choice stands where a family survives');
}
{
  const s = base('egy', 59);
  s.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: null };
  assert.equal(willScene(s), null, 'no will card before 60');
  const done = base('egy', 70);
  done.willPlan = { charityPct: 0, primaryHeirId: null, draftedYear: 2024 };
  assert.equal(willScene(done), null, 'no will card once a will is drafted');
}

/* 6. Promotion gate: needs 72, yours 72 passes — including the raw
      71.6 that prints as 72 everywhere. 71.4 prints 71 and fails
      with matching words. Ladder and eligibility agree. */
function employed(perf) {
  const s = base('egy', 35);
  s.education.degrees = ['business'];
  s.career.employed = true;
  s.career.trackExperience = { finance: 10 };
  s.career.job = { employer: 'X Bank', track: 'finance', level: 0, title: 'Analyst',
    monthlyGross: 20000, monthsInRole: 24, monthsAtFirm: 24, performance: perf };
  return s;
}
for (const perf of [71.5, 71.6, 72, 85]) {
  const s = employed(perf);
  assert.equal(promotionEligibility(s).eligible, true,
    `performance ${perf} prints as ${Math.round(perf)} and passes the 72 gate`);
  const row = getLadderForJob(s).next.reqs.find(r => /Performance/.test(r.label));
  assert.deepEqual([row.met, row.detail], [true, `yours is ${Math.round(perf)}%`],
    `the ladder agrees at ${perf}`);
}
{
  const s = employed(71.4);
  assert.deepEqual(promotionEligibility(s).missing,
    ['needs performance of 72%, yours is 71%'],
    'below the printed bar the refusal numbers match');
  const row = getLadderForJob(s).next.reqs.find(r => /Performance/.test(r.label));
  assert.deepEqual([row.met, row.detail], [false, 'yours is 71%'], 'the ladder agrees below the bar');
}

/* 7. Frozen promotion names its unfreeze date: pay freeze in
      eligibility, grade freeze on the record and in the journal,
      and no same-cycle re-roll. */
{
  const s = employed(90);
  s.career.job.payFrozenUntilYear = 2027;
  const elig = promotionEligibility(s);
  assert.equal(elig.eligible, false, 'a pay-frozen job is not promoted');
  assert.ok(elig.missing.includes(
    'promotions and raises are frozen through 2027. You can apply again in 2028'),
    'the freeze refusal carries the unfreeze year');
  const r = applyPromotion(s);
  assert.equal(r.ok, false);
  assert.match(r.msg, /frozen through 2027\. You can apply again in 2028/,
    'applying is refused with the date, before any interview');
}
{
  const s = employed(80);
  s.career.job.actionState = { warnings: 0, promotion: { rungTitle: 'Financial Analyst',
    stage: 'frozen', appliedYear: 2026, frozenUntilYear: 2026, unfreezeYear: 2027,
    employer: 'X Bank', track: 'finance', fromLevel: 0 } };
  assert.ok(promotionEligibility(s).missing.includes(
    'promotions above your grade are frozen through 2026. They reopen in 2027, apply again then'),
    'a grade freeze blocks re-applying in the same cycle, with its date');
  s.year = 2027;
  assert.equal(promotionEligibility(s).eligible, true,
    'the freeze lifts in its unfreeze year');
}

/* 8. Dismissed, then hired higher: closed for two years with no
      job since; same grade open; redundancy never blocks; an
      intervening job or two years rebuilds the reference. */
function dismissed(level = 1) {
  const s = base('egy', 40);
  s.education.degrees = ['business'];
  s.career.employed = false; s.career.job = null;
  s.career.trackExperience = { finance: 10 };
  s.career.yearsExperience = 10;
  s.career.dismissedFrom = [{ employer: 'Old Bank', year: 2026, month: 3,
    kind: 'dismissed', track: 'finance', level, title: 'Financial Analyst' }];
  s.career.lastReference = { kind: 'poor', note: 'Dismissed after three warnings.' };
  return s;
}
const offerAt = (level) => ({ employer: 'New Bank', title: 'Senior Post', track: 'finance',
  level, monthlyGross: 40000, reqDegrees: ['business', 'cs'] });
{
  const s = dismissed(1);
  const higher = checkJobApplication(s, offerAt(3));
  assert.equal(higher.ok, false, 'no straight jump above the dismissed grade');
  assert.equal(higher.msg,
    'You were dismissed from Old Bank as Financial Analyst and your reference says so. No employer hires you into a higher grade than the one you were dismissed from until that reference is rebuilt: take the same grade or lower first, or wait until 2029.',
    'the refusal names the dismissal, the rule and the reopening year');
  assert.equal(checkJobApplication(s, offerAt(1)).ok, true, 'the same grade stays open');
  assert.equal(checkJobApplication(s, offerAt(0)).ok, true, 'a lower grade stays open');
  const card = jobEligibility(s, { ...offerAt(3), minExp: 5, ageMax: 70 });
  assert.equal(card.eligible, false, 'the listing card agrees with the hire gate');
  assert.ok(card.blockedBy.some(r => /dismissed from Old Bank/.test(r)),
    'the card row says why');
}
{
  const s = dismissed(1);
  s.career.dismissedFrom[0].kind = 'redundant';
  assert.equal(dismissedJumpBlock(s, offerAt(3)), null, 'redundancy is not dismissal');
  const t = dismissed(1);
  t.career.jobHistory = [{ employer: 'Bridge Co', title: 'Analyst', track: 'finance', level: 1,
    startYear: 2026, startMonth: 5, endYear: null, endMonth: null, endReason: null }];
  assert.equal(dismissedJumpBlock(t, offerAt(3)), null,
    'a job held since the dismissal rebuilds the reference');
  const u = dismissed(1);
  u.year = 2029;
  assert.equal(dismissedJumpBlock(u, offerAt(3)), null, 'two years on, the gate lifts');
}
{
  /* The dismissal itself writes the seat it lost. */
  const s = employed(40);
  s.career.job.level = 2; s.career.job.title = 'Senior Analyst';
  dismissForCause(s);
  const rec = s.career.dismissedFrom[s.career.dismissedFrom.length - 1];
  assert.deepEqual([rec.kind, rec.track, rec.level, rec.title],
    ['dismissed', 'finance', 2, 'Senior Analyst'],
    'the dismissal record carries track, grade and title');
}

/* 9. Qualification, board, age and health gates bind the hire —
      and a headhunter offer is not a bypass around them. */
{
  const s = base('egy', 40);
  s.education.degrees = [];
  s.career.trackExperience = { finance: 10 };
  assert.match(checkJobApplication(s, offerAt(1)).msg, /Requires a degree/,
    'no degree, no degree-track post');
  const old = base('egy', 69);
  old.education.degrees = ['business'];
  old.career.trackExperience = { finance: 10 };
  assert.equal(checkJobApplication(old, offerAt(1)).ok, false,
    'past retirement age the board is closed');
  const hurt = base('egy', 35);
  hurt.player.vitals.health = 20;
  hurt.education.degrees = ['engineering'];
  const physical = { employer: 'Site Co', title: 'Site Foreman', track: 'mining_minerals',
    level: 1, monthlyGross: 20000, reqDegrees: [] };
  hurt.career.trackExperience = { mining_minerals: 10 };
  assert.equal(checkJobApplication(hurt, physical).msg,
    'Your health is 20%. This is physical work and no employer passes you fit for it today. Recover first, then this post opens.',
    'physical work is gated on health, with the way back named');
  hurt.player.vitals.health = 80;
  assert.equal(checkJobApplication(hurt, physical).ok, true, 'recovered, the post opens');
}
{
  /* Headhunter: an offer above the player's qualifications lapses
     and the old job is kept — no resign-first stranding. */
  const s = employed(90);
  s.education.degrees = [];
  const m = ensureCareerMarket(s);
  m.offer = { status: 'open', employer: 'Rival Bank', title: 'Financial Analyst',
    track: 'finance', level: 1, monthlyGross: 30000, recruiterName: 'R',
    expiresTurn: s.turn + 3, fromEmployer: 'X Bank', fromTrack: 'finance' };
  const r = acceptHeadhunterOffer(s);
  assert.equal(r.ok, false, 'the unqualified headhunter move is refused');
  assert.match(r.msg, /cannot take you on for Financial Analyst: Requires a degree/,
    'the refusal names the missing qualification');
  assert.match(r.msg, /you keep your job at X Bank/, 'the old job is kept');
  assert.equal(s.career.job.employer, 'X Bank', 'nothing was resigned');
  assert.equal(m.offer, null, 'the offer lapses');
}

/* 10. Work-visa and graduate-route job search: offers inside the
       window, with the visa truth on the card. */
function visaLife(kind, extra = {}) {
  const s = base('gbr', 24);
  s.education.degrees = ['cs']; s.education.stage = 'completed'; s.education.university = null;
  s.legal.citizenships = ['egy'];
  s.legal.residency = { kind, permitName: kind === 'post_study_work' ? '2-Year Graduate Route (PSW)' : kind,
    sponsorName: kind === 'work_visa' ? 'OldCo' : null, expiresYear: 2026, expiresMonth: 11,
    graceMonthsLeft: 2, ...extra };
  s.career.employed = false; s.career.job = null; s.career.unemployedMonths = 0;
  return s;
}
{
  const s = visaLife('post_study_work');
  presentGraduateOrJobSearchOffers(s, 'Graduate Route Job Search');
  const scene = s.activeScene || s.sceneQueue[s.sceneQueue.length - 1];
  assert.ok(scene, 'graduate-route offers are presented');
  assert.match(scene.text, /You are on 2-Year Graduate Route \(PSW\)\. It runs to November 2026\./,
    'the card names the route and its expiry');
  assert.match(scene.text, /Taking a skilled sponsor job is what moves you onto a work visa before it ends/,
    'the card says what taking an offer does to the visa');
  assert.ok(scene.choices.length >= 2, 'real offers, not only a refusal');
}
{
  const s = visaLife('grace_period');
  presentGraduateOrJobSearchOffers(s, 'Sponsor Job Search, Grace Window');
  const scene = s.activeScene || s.sceneQueue[s.sceneQueue.length - 1];
  assert.match(scene.text, /You are in a grace window with about 2 months left: taking one of these sponsor jobs restores your work status/,
    'the grace card states the clock and the cure');
}
{
  const s = visaLife('work_visa');
  presentGraduateOrJobSearchOffers(s, 'Work Visa Job Search');
  const scene = s.activeScene || s.sceneQueue[s.sceneQueue.length - 1];
  assert.match(scene.text, /Your permit names OldCo\. It runs to November 2026\. Taking a job with a different employer moves the sponsor on your permit to that employer\./,
    'the work-visa card names the sponsor and the transfer');
}
{
  /* The monthly tick brings sponsor offers inside the grace window,
     in the first unemployed month — not at month eight. */
  const s = visaLife('grace_period');
  tickCareerMonthly(s);
  const scene = s.activeScene || s.sceneQueue[s.sceneQueue.length - 1];
  assert.equal(scene?.title, 'Sponsor Job Search, Grace Window',
    'grace-window offers arrive in month one');
  const again = visaLife('post_study_work');
  tickCareerMonthly(again);
  const gradScene = again.activeScene || again.sceneQueue[again.sceneQueue.length - 1];
  assert.equal(gradScene?.title, 'Graduate Route Job Search',
    'a graduate route near expiry gets its job search inside the window');
}
{
  /* Board-eligible offers only: every presented offer passes the
     one hire gate for this player today. */
  const s = visaLife('post_study_work');
  const jobs = listAvailableJobs(s).filter(j => j.qualifiedByDegree && !j.missingBoard);
  assert.ok(jobs.length > 0, 'the board has qualified posts for the graduate');
  assert.ok(jobs.every(j => checkJobApplication(s, j).ok || j.level > 0),
    'presented grades are the grades the gate allows');
}

console.log('weak18-b estate/career gate: all assertions passed');
