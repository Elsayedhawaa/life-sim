// Review slice A flaws, proven headless on 30ed9b7a and fixed here:
// (1) a visa decision printed weeks that contradicted its own date when
//     an interview was drawn ("about 4 weeks (March 2026)" from January);
// (2) the Gulf wasta channel needed no contact at all, though its data
//     says reqExpatContact — the best channel was open to a stranger;
// (3) Saudi and UAE Gulf applications lodged together both came back, the
//     second offer overwrote the first, and the first card went dead;
// (4) a master's abroad priced Hull, UCL and Imperial at exactly the same
//     fee and London living at Hull living, so the university pick and
//     the city changed nothing; the screen also said "1 years".
import assert from 'node:assert/strict';
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const V = await import('../src/systems/visaMigrationEngine.js');
const C = await import('../src/systems/completeLifeSystems.js');
const { studyAbroadQuote } = await import('../src/systems/studyAbroadPlanning.js');

function base(seed = 7) {
  const S = createNewLifeState({ seed, country: 'egy', birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 28;
  S.money.cash = 1e12; S.money.savings = 1e9;
  S.education.stage = 'completed';
  S.education.degrees = ['engineering'];
  S.education.degreeRecords = [{ majorId: 'engineering', university: 'Alexandria University', country: 'egy', year: 2022 }];
  S.education.languages = ['Arabic', 'English (Fluent)', 'German (Fluent)'];
  S.legal.passports = [{ country: 'egy', issuedYear: 2024, expiresYear: 2031 }];
  S.career.yearsExperience = 5;
  return S;
}

/* 1. Printed weeks and decision date agree, interview or not, on every
      waiting route tried across seeds. */
for (let seed = 1; seed <= 25; seed++) {
  const S = base(seed);
  const r = C.applyGermanChancenkarte(S);
  assert.ok(r.ok, r.msg);
  const [app] = V.pendingApplicationsView(S);
  const months = app.readyMonth - app.appliedAt;
  assert.equal(r.msg,
    `Papers sent (10 points). The Chancenkarte decision is due in about ${app.weeks} weeks (${app.decisionDate}).`);
  assert.ok(months === 1 ? app.weeks <= 6 : app.weeks > 6,
    `seed ${seed}: ${app.weeks} weeks must land ${months} month(s) out, not contradict the date`);
  if (app.interview) assert.ok(app.weeks >= 7, 'an interview adds its month to the printed weeks');
}
{
  const S = base(7);
  const r = V.applyPremiumOrGoldenResidency(S, 'uae');
  const [app] = V.pendingApplicationsView(S);
  assert.equal(r.msg,
    `Papers sent. The 10-Year UAE Investor Golden Visa decision is due in about ${app.weeks} weeks (${app.decisionDate}).`);
  assert.ok(app.weeks > 6, 'the March decision no longer claims 4 weeks');
}
console.log('waiting weeks tell the truth OK');

/* 2. Wasta needs a live contact in the destination; with one, it opens. */
{
  const S = base();
  assert.equal(V.gulfChannelLock(S, 'sau', 'friend_wasta'),
    'Expat Friend Referral (Wasta) needs a friend or relative already living in Saudi Arabia who can put your name in. You know nobody there yet.');
  assert.equal(V.applyGulfWorkChannel(S, 'sau', 'friend_wasta').ok, false,
    'no contact, no wasta application, and no fee taken');
  const friendId = Object.keys(S.people).find(id => id !== S.player.id);
  S.relations.friendIds = [friendId];
  S.people[friendId].alive = true;
  S.people[friendId].residenceCountry = 'sau';
  assert.equal(V.gulfWastaContact(S, 'sau').id, friendId, 'the contact is the named person there');
  assert.equal(V.gulfChannelLock(S, 'sau', 'friend_wasta'), '', 'with a contact in Saudi Arabia the channel opens');
  assert.notEqual(V.gulfChannelLock(S, 'uae', 'friend_wasta'), '',
    'a contact in Saudi Arabia is not a contact in the UAE');
}
console.log('wasta contact OK');

/* 3. One Gulf route at a time: the second application is refused in
      plain words and the first offer card stays the held offer. */
{
  const S = base(1);
  assert.ok(V.applyGulfWorkChannel(S, 'sau', 'direct_portal').ok);
  const second = V.applyGulfWorkChannel(S, 'uae', 'direct_portal');
  assert.equal(second.ok, false);
  assert.match(second.msg,
    /^Your Saudi Arabia application is already being processed\. A decision is due in [A-Z][a-z]+ 2026; wait for it before applying to the other Gulf country\.$/);
  S.month = 4;
  V.processPendingVisaApplications(S);
  assert.equal(S.legal.gulfOffer.destCountry, 'sau', 'the Saudi offers are the held offers, not overwritten');
  assert.equal(S.activeScene.title, 'Contract offers from Saudi Arabia');
}
console.log('one Gulf route at a time OK');

/* 4. The university and the city change the price abroad. */
{
  const S = base();
  S.education.degrees = ['business'];
  const hull = studyAbroadQuote(S, 'gbr', { level: 'masters', majorId: 'business', uniId: 'gbr_hull' });
  const ucl = studyAbroadQuote(S, 'gbr', { level: 'masters', majorId: 'business', uniId: 'gbr_ucl' });
  const imperial = studyAbroadQuote(S, 'gbr', { level: 'masters', majorId: 'business', uniId: 'gbr_imperial' });
  assert.ok(hull.ok && ucl.ok && imperial.ok, hull.reason || ucl.reason || imperial.reason);
  assert.equal(hull.city, 'Hull');
  assert.equal(ucl.city, 'London');
  assert.ok(hull.annualDest < ucl.annualDest,
    `Hull (${hull.annualDest}) must cost less than UCL (${ucl.annualDest})`);
  assert.ok(ucl.annualDest < imperial.annualDest,
    `UCL (${ucl.annualDest}) must cost less than Imperial (${imperial.annualDest})`);
  assert.ok(hull.livingDest < ucl.livingDest,
    `living in Hull (${hull.livingDest}) must cost less than living in London (${ucl.livingDest})`);
  assert.equal(hull.years, 1, 'a UK taught master’s is one year');
  console.log(`abroad prices OK: Hull ${hull.annualDest}+${hull.livingDest}, UCL ${ucl.annualDest}+${ucl.livingDest}, Imperial ${imperial.annualDest}+${imperial.livingDest}`);
}
console.log('review-flaws-a visa/gulf/study pass');
