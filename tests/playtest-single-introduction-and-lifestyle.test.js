import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { tickSingleIntroductionOffer, singleIntroductionEligible, restoreIntroductionOfferScene, introducePartnerProspect } = await import('../src/systems/marriageFamilyEngine.js');
const { noteCreditLimitMonth } = await import('../src/systems/economyEngine.js');

/* Playtest root 1: a single adult meets people on the turn, not only by
   hunting the People tab. Twelve fresh lives stayed single for life. */
function singleAdult(country, age, year, seed = 7) {
  const S = createNewLifeState({ country, seed, birthYear: year - age, familyTier: 'middle', gender: 'm' });
  ensureExtendedState(S);
  S.player.age = age; S.year = year; S.month = 6;
  S.activeScene = null; S.sceneQueue = [];
  return S;
}

/* Egypt, where meetings run through family: the offer is a family one and
   accepting it starts a real dating couple record. */
{
  const S = singleAdult('egy', 28, 2026);
  const offer = tickSingleIntroductionOffer(S, { force: true });
  assert.ok(offer, 'single adult is offered an introduction');
  assert.equal(offer.channel, 'family_intro', 'Egypt offer comes through family');
  assert.ok(S.activeScene, 'offer is a card the player answers');
  assert.equal(S.activeScene.baseId, 'introduction_offer');
  /* The card survives a reload: it rebuilds from its snapshot. */
  const saved = JSON.parse(JSON.stringify(S.activeScene));
  const restored = restoreIntroductionOfferScene(S, saved);
  assert.ok(restored && restored.choices.length === 3, 'offer card restores after reload');
  S.activeScene.choices[0].effect(S);
  assert.ok(S.relations.partnerId && S.people[S.relations.partnerId]?.alive, 'accepting meets a real partner');
  assert.ok(S.marriage.couples.some(c => c.stage === 'dating'), 'accepting opens the dating couple record');
  assert.equal(singleIntroductionEligible(S), false, 'no second offer while seeing someone');
}

/* Declining spaces offers out; "not looking" spaces them further. */
{
  const S = singleAdult('gbr', 30, 2026, 9);
  tickSingleIntroductionOffer(S, { force: true });
  S.activeScene.choices[1].effect(S); /* Not now */
  assert.equal(S.marriage.nextIntroOfferYear, 2028);
  S.activeScene = null;
  assert.equal(tickSingleIntroductionOffer(S, { force: true }), null, 'no re-offer the year after a refusal');
  S.year = 2028;
  assert.ok(tickSingleIntroductionOffer(S, { force: true }), 'offer returns after the spacing');
  S.activeScene.choices[2].effect(S); /* I'm not looking */
  assert.equal(S.marriage.nextIntroOfferYear, 2033, 'not looking spaces offers five years');
}

/* No offers to a child, an older adult past the band, or a married player. */
for (const [age, year] of [[16, 2026], [70, 2026]]) {
  const S = singleAdult('usa', age, year, 11);
  assert.equal(tickSingleIntroductionOffer(S, { force: true }), null, `no offer at ${age}`);
}
{
  const S = singleAdult('usa', 32, 2026, 13);
  tickSingleIntroductionOffer(S, { force: true });
  S.activeScene.choices[0].effect(S);
  S.relations.spouseIds = [S.relations.partnerId];
  S.activeScene = null; S.marriage.nextIntroOfferYear = 0;
  assert.equal(tickSingleIntroductionOffer(S, { force: true }), null, 'no offer while married');
}

/* The partner's job belongs to the year: no software designers in 1970. */
for (let seed = 1; seed <= 30; seed++) {
  const S = singleAdult('usa', 26, 1970, seed);
  const r = introducePartnerProspect(S, 'social');
  assert.ok(r.ok, 'introduction works in 1970');
  assert.notEqual(r.partner.career.title, 'Software Designer', `1970 partner job is era-true (seed ${seed})`);
}

/* Playtest root 2: the default household standard steps down after three
   straight months at the credit limit; a player-chosen one is respected. */
{
  const S = singleAdult('egy', 40, 2026, 17);
  S.money.lifestyleMode = 'comfortable';
  assert.equal(noteCreditLimitMonth(S, true), null, 'one month at the limit changes nothing');
  assert.equal(noteCreditLimitMonth(S, true), null, 'two months change nothing');
  assert.equal(noteCreditLimitMonth(S, true), 'frugal', 'third straight month steps the standard down');
  assert.equal(S.money.lifestyleMode, 'frugal');
  assert.ok(S.journal.some(j => /stepped down from comfortable to frugal/.test(j.text)), 'the step-down is journalled in plain words');
  noteCreditLimitMonth(S, true); noteCreditLimitMonth(S, true);
  assert.equal(noteCreditLimitMonth(S, true), null, 'frugal is the floor');
}
{
  const S = singleAdult('egy', 40, 2026, 19);
  S.money.lifestyleMode = 'lavish';
  S.money.lifestyleSetByPlayer = true;
  noteCreditLimitMonth(S, true); noteCreditLimitMonth(S, true);
  assert.equal(noteCreditLimitMonth(S, true), null, 'a player-chosen standard is not overridden');
  assert.equal(S.money.lifestyleMode, 'lavish');
  /* A month under the limit breaks the run. */
  S.money.lifestyleSetByPlayer = false;
  noteCreditLimitMonth(S, false);
  assert.equal(S.money.creditLimitMonths, 0, 'run resets under the limit');
  assert.equal(noteCreditLimitMonth(S, true), null, 'counting restarts after a clear month');
}
console.log('PASS playtest-single-introduction-and-lifestyle');
