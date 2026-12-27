import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { convertCurrency } from '../src/data/economy.js';
import { formatMoney } from '../src/data/countries.js';
import { convertFinancesOnCountryMove, settleHouseholdMonth } from '../src/systems/economyEngine.js';
import { tickEngagementConsent } from '../src/systems/marriageFamilyEngine.js';
import { renderMarriageContractHtml } from '../src/ui/documents.js';
import { tickHomeLandlord } from '../src/systems/homeLandlord.js';
import { studyAbroadQuote, abroadUniversities } from '../src/systems/studyAbroadPlanning.js';
import { applyStudyAbroad, pendingApplicationsView, withdrawVisaApplication, executeCountryRelocation, gulfChannelLock, overseasScholarshipLock, processPendingVisaApplications } from '../src/systems/visaMigrationEngine.js';
import { getCurrentChapter } from '../src/systems/storyLibrary.js';
import { localPostgradQuote, localPostgradOptions } from '../src/systems/completeLifeSystems.js';
import { renderWorldTabHtml, renderPeopleTabHtml } from '../src/ui/views.js';

function base(country = 'egy', seed = 55) {
  const s = createNewLifeState({ country, seed, birthYear: 2000 });
  ensureExtendedState(s);
  s.year = 2026; s.month = 2; s.player.age = 26;
  s.money.cash = 1e8; s.money.savings = 0;
  s.education.stage = 'graduated_high'; s.education.highSchoolScore = 99;
  s.education.languages = ['English (IELTS 8.0)'];
  s.legal.passports[0].expiresYear = 2036;
  s.legal.military.travelPermitted = true;
  return s;
}
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

/* 1. Old amounts keep their currency: shabka paid in EGP stays EGP after a
   move to the UK, the flat engagement view converts its live mahr with the
   couple, and the contract prints the agreed EGP figure with today's GBP
   equivalent — never the converted number under an EGP label. */
{
  const s = base();
  const partnerId = s.relations.motherId;
  const couple = newCoupleRecord(s, 'player', partnerId, {
    stage: 'engaged', country: 'egy', mahrPrompt: 50000, mahrDeferred: 80000,
    shabkaGrams: 40, qaimaValueLocal: 420000, engagementGoldPaidLocal: 120000,
    engagementMedicalPaidLocal: 3000,
  });
  couple.money.qaimaSigned = true;
  s.marriage.couples = [couple];
  syncCoupleToLegacy(s, couple);
  convertFinancesOnCountryMove(s, 'egy', 'gbr');
  s.country = 'gbr'; s.city = 'London';
  assert.equal(couple.money.engagementGoldPaidLocal, 120000, 'shabka paid amount is history, not converted');
  assert.equal(couple.money.engagementCountry, 'egy', 'shabka paid amount keeps EGP');
  assert.equal(couple.money.mahrDeferred, Math.round(convertCurrency(80000, 'egy', 'gbr', 2026)), 'live mahr obligation converts in value');
  assert.equal(s.marriage.engagement.mahrDeferred, couple.money.mahrDeferred, 'flat engagement view converts with the couple, no EGP number read as GBP');
  assert.equal(s.marriage.engagement.engagementGoldPaidLocal, 120000);
  assert.equal(s.marriage.engagement.engagementCountry, 'egy');
  assert.deepEqual(couple.money.originalMoney, { country: 'egy', mahrPrompt: 50000, mahrPromptPaid: 0, mahrDeferred: 80000, mahrDeferredPaid: 0, qaimaValueLocal: 420000 });

  const people = strip(renderPeopleTabHtml(s, { peopleSub: 'marriage' }));
  assert.ok(people.includes(`paid ${formatMoney(120000, 'egy')}`), `engagement panel names shabka in EGP: ${people.slice(0, 400)}`);
  assert.ok(!people.includes(formatMoney(120000, 'gbr')), 'engagement panel never prints the shabka as GBP');

  /* A called-off engagement in London refunds the GBP value of the EGP
     shabka, not 120,000 GBP. */
  const partner = s.people[partnerId];
  partner.alive = true; partner.residenceCountry = 'gbr'; partner.city = 'London';
  partner.rel = { ...(partner.rel || {}), affection: 5, trust: 5, resentment: 95, respect: 20, lastContactYear: 2026, lastContactMonth: 2, memories: [] };
  couple.engagementStartedAt = { year: 2023, month: 2 };
  s.marriage.engagement.engagementStartedAt = { year: 2023, month: 2 };
  const cashBefore = s.money.cash;
  const out = tickEngagementConsent(s, { erode: false });
  assert.ok(out?.cancelled, 'strained engagement cancels');
  const expected = Math.round(convertCurrency(120000, 'egy', 'gbr', 2026));
  assert.ok(Math.abs((s.money.cash - cashBefore) - expected) < 2, `refund is ${expected} GBP value, got ${s.money.cash - cashBefore}`);
  assert.equal(couple.money.engagementGoldReturnedLocal, 120000, 'returned total stays in the original money');
}
{
  const s = base();
  const couple = newCoupleRecord(s, 'player', s.relations.motherId, {
    stage: 'married', country: 'egy', mahrPrompt: 50000, mahrDeferred: 80000,
    shabkaGrams: 40, qaimaValueLocal: 420000, engagementGoldPaidLocal: 120000,
  });
  couple.money.qaimaSigned = true;
  s.marriage.couples = [couple];
  syncCoupleToLegacy(s, couple);
  convertFinancesOnCountryMove(s, 'egy', 'gbr');
  s.country = 'gbr';
  syncCoupleToLegacy(s, couple);
  const contract = s.marriage.contracts[0];
  assert.equal(contract.country, 'egy');
  assert.equal(contract.moneyCountry, 'gbr');
  const html = strip(renderMarriageContractHtml(s, contract));
  assert.ok(html.includes(formatMoney(50000, 'egy')), `contract prints agreed prompt mahr in EGP: ${html}`);
  assert.ok(html.includes(formatMoney(80000, 'egy')), 'contract prints agreed deferred mahr in EGP');
  assert.ok(html.includes(formatMoney(420000, 'egy')), 'contract prints agreed qaima in EGP');
  assert.ok(html.includes(`paid ${formatMoney(120000, 'egy')}`), 'contract prints shabka paid in EGP');
  assert.ok(!html.includes(formatMoney(contract.mahrPrompt, 'egy')), 'converted number is never labelled EGP');
}

/* 2. Household currency settled after return: a spouse's own savings
   convert on the move out and back, so the settlement never pays a
   contribution in one money out of savings held in another. */
{
  const s = base();
  const spId = s.relations.motherId;
  s.relations.spouseIds = [spId];
  const sp = s.people[spId];
  sp.alive = true; sp.residenceCountry = 'egy';
  sp.career = { employed: true, monthlyIncomeNative: 20000, savingsLocal: 1000000, title: 'Teacher', employer: 'School' };
  executeCountryRelocation(s, 'gbr', { kind: 'work_visa', permitName: 'Work', expiresYear: 2029, expiresMonth: 2 }, true, {});
  assert.equal(sp.residenceCountry, 'gbr');
  assert.equal(sp.career.savingsLocal, Math.round(convertCurrency(1000000, 'egy', 'gbr', 2026)), 'spouse savings convert to GBP on the move');
  const savingsGbp = sp.career.savingsLocal;
  settleHouseholdMonth(s);
  assert.ok(sp.career.savingsLocal < savingsGbp * 1.2, `settlement keeps spouse savings in GBP scale (${savingsGbp} -> ${sp.career.savingsLocal})`);
  executeCountryRelocation(s, 'egy', { kind: 'citizen' }, true, {});
  assert.equal(sp.residenceCountry, 'egy');
  assert.ok(Math.abs(sp.career.savingsLocal - convertCurrency(savingsGbp, 'gbr', 'egy', 2026)) < 30000,
    `spouse savings settle back near their EGP value, got ${sp.career.savingsLocal}`);
  assert.ok(sp.career.savingsLocal < 1100000, 'no GBP number survives as EGP after the return');
}

/* 3. Rent review stops after leaving the country: the Cairo landlord does
   not review, inherit into, or chase the London rent. */
{
  const s = base();
  s.housing.mode = 'rent'; s.housing.monthlyRent = 5000;
  s.housing.currentHomeName = 'Cairo flat';
  s.housing.landlordEntityId = 'person:landlord:cairo';
  s.world = { version: 1, entities: { 'person:landlord:cairo': { id: 'person:landlord:cairo', kind: 'person', name: 'Old Cairo Landlord', country: 'egy', bornYear: 1950, alive: true, links: [{ to: 'player', as: 'landlord' }] } } };
  executeCountryRelocation(s, 'gbr', { kind: 'work_visa', permitName: 'Work', expiresYear: 2029, expiresMonth: 2 }, false, {});
  assert.equal(s.housing.landlordEntityId, null, 'old landlord slot cleared on leaving');
  assert.equal(s.housing.rentCountry, 'gbr');
  for (let y = 2027; y < 2045; y++) { s.year = y; tickHomeLandlord(s); }
  assert.ok(!s.journal.some(j => /Old Cairo Landlord/.test(j.text)), 'old landlord never reviews or writes about the new home');
  assert.notEqual(s.housing.landlordEntityId, 'person:landlord:cairo', 'a landlord for the new home takes the slot');
  /* Even a stale save that still points at the old landlord is guarded:
     the roster replaces him with this country's landlord, and with the
     review year already stamped the rent does not move that tick. */
  s.housing.landlordEntityId = 'person:landlord:cairo';
  s.year = 2046; s.lastHomeRentReviewYear = 2046;
  const rentBeforeStale = s.housing.monthlyRent;
  tickHomeLandlord(s);
  assert.equal(s.housing.monthlyRent, rentBeforeStale, 'stale landlord id cannot review a foreign rent');
  assert.notEqual(s.housing.landlordEntityId, 'person:landlord:cairo');
}

/* 4. Study: subject picker honoured, origin city truthful, reserved fees
   visible with header/panel truth, withdrawal refunds, blocked screen
   signposts IELTS, and a student milestone is not work. */
{
  const s = base(); s.player.age = 18; s.city = 'Alexandria';
  const hull = abroadUniversities(s, 'gbr').find(u => u.name === 'University of Hull');
  assert.ok(hull);
  const q = studyAbroadQuote(s, 'gbr', { uniId: hull.id, majorId: 'law' });
  assert.ok(q.ok, q.reason);
  assert.equal(q.majorId, 'law', 'picked subject honoured in the quote');
  assert.equal(q.city, 'Hull');
  assert.equal(q.originCity, 'Alexandria', 'origin city is where the application is made from');

  const unsupported = studyAbroadQuote(s, 'gbr', { uniId: hull.id, majorId: 'architecture' });
  if (!unsupported.ok) assert.match(unsupported.reason, /not taught at University of Hull|Choose a different subject/);

  const cashBefore = s.money.cash;
  const r = applyStudyAbroad(s, 'gbr', 'law', { uniId: hull.id });
  assert.ok(r.ok && r.pending, r.msg);
  assert.equal(s.country, 'egy', 'student stays home while the visa is decided');
  assert.equal(Math.round(cashBefore - s.money.cash), q.totalPlayer, 'reserved amount leaves cash once');
  const pending = pendingApplicationsView(s).find(a => a.key === 'study_abroad');
  assert.equal(pending.reservedPlayer, q.totalPlayer, 'reserved line data is on the waiting view');
  assert.equal(pending.reservedCountry, 'egy');
  assert.equal(pending.studyMajorLabel, q.majorLabel);
  assert.equal(studyAbroadQuote(s, 'gbr', { uniId: hull.id, majorId: 'law' }).ok, false, 'quote locks while an application waits');

  const world = strip(renderWorldTabHtml(s, { worldSub: 'global', studyDest: 'gbr', studyUni: hull.id, studyMajor: 'law' }));
  assert.ok(world.includes(`${formatMoney(q.totalPlayer, 'egy')} reserved`), `header/panel name the reserved money: ${world.slice(0, 600)}`);
  assert.ok(world.includes('Application already waiting'), 'study panel state matches the waiting application');
  assert.ok(world.includes('reserved money refunded'), 'withdraw button tells the truth about reserved money');
  assert.ok(!world.includes('Pay and move to study'), 'no pay-and-move promise while a visa waits');
  assert.ok(world.includes('from Alexandria'), 'panel names the true origin city');
  assert.ok(world.includes('Student loan'), 'loan funding is offered in the picker');

  const cashWaiting = s.money.cash;
  const w = withdrawVisaApplication(s, 'study_abroad');
  assert.ok(w.ok, w.msg);
  assert.equal(Math.round(s.money.cash - cashWaiting), q.totalPlayer, 'withdrawal refunds the whole reservation');
  assert.match(w.msg, /reserved .* refunded/);
  assert.equal(pendingApplicationsView(s).length, 0);
}
{
  /* Parents-funded reservation refunds to the family, not the player. */
  const s = base(); s.player.age = 18;
  for (const id of [s.relations.fatherId, s.relations.motherId]) {
    s.people[id].alive = true; s.people[id].residenceCountry = 'egy';
    s.people[id].career = { ...(s.people[id].career || {}), savingsLocal: 5e7, monthlyIncomeNative: 20000 };
  }
  const q = studyAbroadQuote(s, 'gbr', { majorId: 'cs', funding: 'parents' });
  assert.ok(q.ok, q.reason);
  const familyBefore = [s.relations.fatherId, s.relations.motherId].reduce((n, id) => n + s.people[id].career.savingsLocal, 0);
  const cashBefore = s.money.cash;
  const r = applyStudyAbroad(s, 'gbr', 'cs', { funding: 'parents' });
  assert.ok(r.ok && r.pending, r.msg);
  assert.equal(s.money.cash, cashBefore, 'parents-funded reservation does not touch player cash');
  withdrawVisaApplication(s, 'study_abroad');
  assert.equal(s.money.cash, cashBefore, 'parents-funded refund does not become player cash');
  const familyAfter = [s.relations.fatherId, s.relations.motherId].reduce((n, id) => n + s.people[id].career.savingsLocal, 0);
  assert.ok(Math.abs(familyAfter - familyBefore) < 2, `family savings restored (${familyBefore} -> ${familyAfter})`);
}
{
  /* Granted study move: enrolment is in the picked subject, in the
     university city, with Alexandria as the origin — never "from London". */
  const s = base(); s.player.age = 18; s.city = 'Alexandria';
  const hull = abroadUniversities(s, 'gbr').find(u => u.name === 'University of Hull');
  const r = applyStudyAbroad(s, 'gbr', 'law', { uniId: hull.id });
  assert.ok(r.ok && r.pending, r.msg);
  const app = s.legal.pendingVisaApplications[0];
  s.year = Math.floor((app.readyMonth - 1) / 12); s.month = app.readyMonth - s.year * 12;
  processPendingVisaApplications(s);
  assert.equal(s.country, 'gbr');
  assert.equal(s.city, 'Hull', 'student lives in the university city');
  assert.equal(s.education.university.majorId, 'law', 'picked subject is the enrolled subject');
  assert.equal(s.education.university.originCity, 'Alexandria');
  assert.ok(s.journal.some(j => /having come from Alexandria/.test(j.text)), 'journal names the true origin');
  assert.ok(!s.journal.some(j => /moved from London to Hull/.test(j.text)), 'no invented London origin');
}
{
  const s = base(); s.player.age = 18; s.education.languages = [];
  const q = studyAbroadQuote(s, 'gbr', { majorId: 'cs' });
  assert.equal(q.ok, false);
  assert.match(q.reason, /Education tab, under Language Certifications \(IELTS/, 'blocked study screen signposts where IELTS is');
  assert.match(overseasScholarshipLock(s, 'gbr'), /Education tab, under Language Certifications \(IELTS/);
  const world = strip(renderWorldTabHtml(s, { worldSub: 'global', studyDest: 'gbr' }));
  assert.ok(world.includes('IELTS (Education tab'), 'study panel signposts IELTS');
}
{
  const s = base(); s.player.age = 42;
  s.education.degrees = ['cs']; s.education.stage = 'completed';
  s.career.yearsExperience = 15; s.career.employed = false; s.career.job = null;
  s.postgrad = { active: { tier: 'masters_mba', label: "Master's in Business", monthsLeft: 12 }, completed: [] };
  const chapter = getCurrentChapter(s);
  assert.notEqual(chapter.id, 'building', 'postgraduate student is not in the earning chapter');
  assert.match(chapter.meaning, /You are a student/);
  assert.ok(chapter.beats.some(b => /Studying/.test(b.text)), 'student beat is on the chapter card');
  assert.ok(!chapter.beats.some(b => /Find your next job/.test(b.text)), 'no find-a-job beat while studying');
}
{
  /* Local postgrad subject picker: quote, options and enrolment subject
     are the picked one, and picker fees price that subject. */
  const s = base();
  s.education.degrees = ['cs']; s.education.stage = 'completed';
  const q = localPostgradQuote(s, 'masters_mba', null, 'psychology');
  assert.equal(q.majorId, 'psychology');
  assert.equal(q.subjectPicked, true);
  assert.match(q.label, /Psychology/);
  const opts = localPostgradOptions(s, 'masters_mba', 'psychology');
  assert.ok(opts.length > 0 && opts.every(o => o.majorId === 'psychology'), 'university picker prices the picked subject');
}

/* 5. Gulf kafala route fuller and signposted. */
{
  const s = base();
  s.education.degrees = []; s.career.yearsExperience = 0; s.career.employed = false;
  assert.match(gulfChannelLock(s, 'uae', 'headhunt'), /degree.*Education tab|Education tab/);
  assert.match(gulfChannelLock(s, 'uae', 'friend_wasta'), /friend or relative already living/);
  assert.match(gulfChannelLock(s, 'uae', 'internal_transfer'), /Career tab/);
  const world = strip(renderWorldTabHtml(s, { worldSub: 'gulf', gulfTarget: 'uae' }));
  for (const words of ['How kafala works here', 'sponsor, and your employment residence visa lasts two years',
    'Bringing your family needs pay of at least', 'offers then come back for you to accept or refuse',
    '60 days to find a new sponsor or leave', 'end-of-service money', 'sponsor transfer',
    'Years here do not make you a citizen', 'University degree (Education tab)']) {
    assert.ok(world.includes(words), `Gulf page signposts: ${words}`);
  }
  const old = base(); old.year = 1982; old.player.age = 30;
  const oldWorld = strip(renderWorldTabHtml(old, { worldSub: 'gulf', gulfTarget: 'uae' }));
  assert.ok(oldWorld.includes('Direct Application by Post'), 'era label on the Gulf card');
  assert.ok(!oldWorld.includes('Direct Online Application'), 'no online application before home internet');
}

console.log('weak18-c currency/study/Gulf ok: shabka EGP kept, contract originals, spouse savings settled on return, rent review ends at the border, subject/origin/reserved/IELTS signpost, student chapter, kafala route in full');
