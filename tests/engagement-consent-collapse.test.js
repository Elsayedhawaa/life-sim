import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson, newCoupleRecord, syncCoupleToLegacy } from '../src/core/schema.js';
import { COUNTRY_IDS } from '../src/data/countries.js';
import {
  introducePartnerProspect, proposeEngagement, celebrateWedding, toggleEngagementPrenup,
  tickMarriageAndFamilyMonthly, tickEngagementConsent, engagementConsentStanding
} from '../src/systems/marriageFamilyEngine.js';
import { reconnectCourtship } from '../src/systems/courtshipLife.js';
import { loadGameFromStorage } from '../src/core/gameLoop.js';

/* An engagement is consent that must survive to the wedding. Before this,
   a partner at affection 5 / trust 5 / resentment 95, four years engaged,
   married on the wedding tap and charged venue + Mahr + home setup. */
function engaged(country = 'egy', gender = 'm') {
  const S = createNewLifeState({ country, gender, seed: 9, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2026; S.month = 1; S.player.age = 28; S.turn = 300; S.pacing = 'monthly';
  S.money.cash = 5e7; S.money.savings = 0;
  S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'X', monthlyGross: 20000, performance: 70 };
  S.housing.mode = 'rent'; S.housing.monthlyRent = 4000;
  S.legal.military.status = 'exempt';
  S.activeScene = null; S.sceneQueue = [];
  const intro = introducePartnerProspect(S, 'family_intro');
  assert.ok(intro.ok, country + ' intro: ' + intro.msg);
  /* The proposal needs a courtship minimum now: two months for a family
     introduction, three otherwise (marriageFamilyEngine, the datingSince
     check). This couple has been seeing each other since the October before,
     so the proposal lands on the same date as before and every figure in
     this file stays exactly as it was. */
  (intro.partner.courtship ||= {}).startedAt = 2025 * 12 + 10;
  /* The partner has a say now (marriageFamilyEngine): a proposal can come
     back "said not yet" with a cooldown, and a traditional father answers a
     modest first offer with a counter. This couple has been together long
     enough to want it, so the bond is warm, and the ask is repeated at the
     same date until it is accepted; a counter is taken at standard terms.
     The engagement that results is the one every assertion below describes. */
  intro.partner.rel.affection = 90;
  intro.partner.rel.trust = 90;
  let r = proposeEngagement(S, 'modest', true);
  for (let asks = 0; !r.ok && asks < 50; asks++) {
    if (r.counter) r = proposeEngagement(S, 'standard', true);
    else { intro.partner.proposalCooldownUntil = 0; r = proposeEngagement(S, 'modest', true); }
  }
  assert.ok(r.ok, country + ' propose: ' + r.msg);
  return [S, intro.partner, S.marriage.couples.find(c => c.stage === 'engaged')];
}
const journalText = (S) => (S.journal || []).map(j => j.text).join('\n');
const collapse = (p) => { p.rel.affection = 5; p.rel.trust = 5; p.rel.resentment = 95; };

/* 1. Egypt, monthly tick: cancelled once, cleanly, from the record. */
{
  const [S, p, couple] = engaged('egy');
  const goldPaid = couple.money.engagementGoldPaidLocal;
  const medicalPaid = couple.money.engagementMedicalPaidLocal;
  assert.ok(goldPaid > 0 && medicalPaid > 0, 'engagement paid split recorded');
  assert.deepEqual(couple.engagementStartedAt, { year: 2026, month: 1 });
  S.familyFortune = { weddingPledge: { partnerId: p.id, share: 0.25 }, weddingOffer: { partnerId: p.id, share: 0.25 }, fundLocal: 12345 };
  collapse(p); S.year = 2030;
  const cash0 = S.money.cash;
  tickMarriageAndFamilyMonthly(S);
  assert.equal(S.marriage.engagement, null);
  assert.equal(S.relations.partnerId, null);
  assert.equal(S.marriage.status, 'single', 'called off is not divorced');
  assert.equal(couple.stage, 'ended');
  assert.match(couple.endedReason, /^consent_withdrawn_/);
  assert.equal(couple.consentCollapse.months, 48);
  assert.equal(p.role, 'ex_partner');
  assert.match(p.relationLabel, /^Former Fianc/);
  assert.equal(p.householdWith, p.id);
  assert.ok(!S.relations.spouseIds.includes(p.id) && !S.relations.exSpouseIds.includes(p.id), 'never a spouse, never an ex-spouse');
  assert.equal(S.marriage.contracts.length, 0, 'no marriage contract was created');
  assert.ok(!S.relations.inLawIds.includes(p.waliId), "partner's father leaves the in-law list");
  assert.equal(S.familyFortune.weddingPledge, null, 'family pledge lapses unpaid');
  assert.equal(S.familyFortune.weddingOffer, null);
  assert.equal(S.familyFortune.fundLocal, 12345, 'family fund untouched');
  /* Money: gold returned at the recorded figure; screening not refunded;
     no venue, prompt/deferred Mahr or Qa'ima charged. */
  assert.equal(S.money.cash - cash0, goldPaid, 'only the recorded gold comes back');
  assert.equal(couple.money.engagementGoldReturnedLocal, goldPaid);
  assert.equal(couple.money.mahrPromptPaid, 0);
  assert.ok(!(S.ledger || []).some(e => /Wedding venue|Prompt Mahr paid|Gehaz/.test(e.label || '')), 'no wedding charge on the ledger');
  assert.match(journalText(S), /called off the wedding after a 48-month engagement/);
  assert.match(journalText(S), /No wedding was charged; no Mahr was charged/);
  assert.ok(p.rel.memories.some(m => m.kind === 'breakup'), 'partner remembers it');
  assert.equal(S.activeScene?.title, `${p.firstName} Called Off the Wedding`);
  assert.ok(S.cooldowns[`engagement_cancelled_${p.id}`] > S.turn, 'cooldown recorded');
  assert.equal(reconnectCourtship(S, p.id).ok, false, 'no immediate reconnect');
  /* Once only: another tick and a wedding tap change nothing. */
  const cash1 = S.money.cash;
  tickMarriageAndFamilyMonthly(S);
  assert.equal(celebrateWedding(S).ok, false);
  assert.equal(S.money.cash, cash1, 'no second refund');
  assert.equal(journalText(S).match(/called off the wedding/g).length, 1, 'one cancellation line');
  /* Reload: record and scene survive, nothing resurrects. */
  globalThis.localStorage = { getItem: () => JSON.stringify(S), setItem() {} };
  const loaded = loadGameFromStorage();
  assert.equal(loaded.marriage.engagement, null);
  assert.equal(loaded.relations.partnerId, null);
  assert.equal(loaded.people[p.id].role, 'ex_partner');
  assert.equal(loaded.activeScene?.title, `${p.firstName} Called Off the Wedding`);
  assert.equal(typeof loaded.activeScene.choices[0].effect, 'function');
}

/* 2. The wedding tap itself cannot spend collapsed consent (ring country). */
{
  const [S, p, couple] = engaged('usa');
  collapse(p);
  const cash0 = S.money.cash;
  const r = celebrateWedding(S);
  assert.equal(r.ok, false);
  assert.match(r.msg, /called off the wedding/);
  assert.equal(S.money.cash - cash0, couple.money.engagementGoldPaidLocal, 'ring returned, venue never charged');
  assert.equal(S.marriage.status, 'single');
  /* Repeated taps on a strained-but-standing engagement do not erode it. */
  const [S2, p2] = engaged('usa');
  p2.rel.affection = 45; p2.rel.trust = 45; p2.rel.resentment = 60;
  S2.money.cash = -100; S2.housing.mode = 'parents';
  const before = [p2.rel.affection, p2.rel.trust];
  celebrateWedding(S2); celebrateWedding(S2);
  assert.deepEqual([p2.rel.affection, p2.rel.trust], before, 'a tap is a check, not a month of erosion');
}

/* 3. Prenup tap is the same door. */
{
  const [S, p] = engaged('gbr');
  collapse(p);
  assert.equal(toggleEngagementPrenup(S).ok, false);
  assert.equal(S.marriage.engagement, null);
}

/* 4. A happy long engagement is safe in all 18 countries: time alone
      cancels nothing, and the wedding still goes ahead. */
assert.equal(COUNTRY_IDS.length, 18);
for (const country of COUNTRY_IDS) {
  const [S, p] = engaged(country);
  p.rel.affection = 85; p.rel.trust = 85; p.rel.resentment = 0; p.rel.respect = 80;
  S.year = 2032; p.rel.lastContactYear = 2032; p.rel.lastContactMonth = 1;
  const standing = engagementConsentStanding(S);
  assert.equal(standing.months, 72, country + ' months');
  assert.equal(standing.collapsed, false, country + ' happy long engagement stands');
  assert.equal(standing.strained, false, country + ' not strained, score ' + standing.score);
  tickMarriageAndFamilyMonthly(S);
  assert.ok(S.marriage.engagement, country + ' still engaged after tick');
  assert.equal(p.rel.affection, 85, country + ' no erosion');
}

/* 5. Strain erodes and warns once per cooldown; repairing it stops both. */
{
  const [S, p, couple] = engaged('egy');
  couple.engagementStartedAt = { year: 2024, month: 1 };
  p.rel.affection = 45; p.rel.trust = 45; p.rel.resentment = 55;
  p.traits.warmth = 30; p.traits.reliability = 30; p.traits.traditionalism = 80;
  p.courtship.deferrals = 4;
  p.rel.memories.unshift({ id: 'm1', kind: 'broke_promise', summary: 'Broke a promise.', weight: 2, year: 2025, month: 6, turn: 290 });
  S.housing.mode = 'parents'; S.money.cash = -500; S.career.employed = false; S.career.job = null;
  const wali = S.people[p.waliId]; wali.rel.trust = 20;
  const standing = engagementConsentStanding(S);
  const ids = new Set(standing.reasons.map(r => r.id));
  for (const id of ['affection', 'trust', 'resentment', 'history', 'traits', 'money', 'housing', 'family', 'time']) {
    assert.ok(ids.has(id), 'strain names ' + id + ': ' + [...ids].join(','));
  }
  assert.ok(standing.strained && !standing.collapsed, 'strained, not yet collapsed: ' + standing.score);
  tickEngagementConsent(S);
  assert.ok(S.marriage.engagement, 'warning month does not cancel outright');
  assert.ok(p.rel.affection < 45 && p.rel.trust < 45, 'strain erodes the bond');
  assert.match(journalText(S), /cannot keep drifting/);
  tickEngagementConsent(S);
  assert.equal(journalText(S).match(/cannot keep drifting/g).length, 1, 'warning is cooldown-guarded');
  /* Repair: bond, home, money, work, family. */
  p.rel.affection = 80; p.rel.trust = 80; p.rel.resentment = 5;
  p.rel.lastContactYear = S.year; p.rel.lastContactMonth = S.month;
  S.housing.mode = 'rent'; S.money.cash = 5e7; S.career.employed = true;
  S.career.job = { title: 'Analyst', monthlyGross: 20000, performance: 70 };
  wali.rel.trust = 80; wali.rel.affection = 80; wali.rel.respect = 80;
  const repaired = engagementConsentStanding(S);
  assert.equal(repaired.strained, false, 'repaired standing, score ' + repaired.score);
  tickEngagementConsent(S);
  assert.equal(p.rel.affection, 80, 'no erosion once repaired');
  assert.ok(S.marriage.engagement);
}

/* 6. Country law shapes the strain: parents' home counts where a marital
      home is expected, not where cohabitation is recognised. */
{
  const [Se, pe, ce] = engaged('egy');
  const [Su, pu, cu] = engaged('usa');
  for (const [S, p, c] of [[Se, pe, ce], [Su, pu, cu]]) {
    c.engagementStartedAt = { year: 2024, month: 1 };
    p.rel.affection = 60; p.rel.trust = 60; p.rel.resentment = 20;
    p.traits.warmth = 50; p.traits.reliability = 50; p.traits.traditionalism = 50;
    S.housing.mode = 'parents';
    p.rel.lastContactYear = S.year; p.rel.lastContactMonth = S.month;
  }
  assert.ok(engagementConsentStanding(Se).reasons.some(r => r.id === 'housing'), 'Egypt: no marital home is a strain');
  assert.ok(!engagementConsentStanding(Su).reasons.some(r => r.id === 'housing'), 'USA: parents\u2019 home is not, by itself');
}

/* 7. Old save with no paid figure: no invented refund. Female player:
      she never paid the Shabka, so nothing is debited from her. */
{
  const [S, p, couple] = engaged('egy');
  delete couple.money.engagementGoldPaidLocal;
  collapse(p);
  const cash0 = S.money.cash;
  tickEngagementConsent(S);
  assert.equal(S.money.cash, cash0, 'unknown paid figure, no invented refund');
  assert.ok(!/was returned/.test(journalText(S)));
}
{
  const [S, p, couple] = engaged('egy', 'f');
  assert.equal(couple.money.engagementGoldPaidLocal, 0, 'groom-side gold was not her payment');
  collapse(p);
  const cash0 = S.money.cash;
  tickEngagementConsent(S);
  assert.equal(S.money.cash, cash0, 'nothing debited or credited to her');
  assert.equal(S.marriage.engagement, null);
}

/* 8. Beside an existing marriage (polygamy path): only the engagement
      ends; the wife and the married status are untouched. */
{
  const [S, p] = engaged('egy');
  const wife = createPerson(S, { gender: 'f', age: 30, role: 'spouse', nationality: 'egy' });
  S.people[wife.id] = wife;
  const married = newCoupleRecord(S, 'player', wife.id, { stage: 'married', country: 'egy' });
  S.marriage.couples.push(married);
  syncCoupleToLegacy(S, married);
  S.relations.partnerId = p.id; // the engaged second match stands beside her
  collapse(p);
  tickEngagementConsent(S);
  assert.equal(S.marriage.engagement, null);
  assert.deepEqual(S.relations.spouseIds, [wife.id], 'first marriage untouched');
  assert.equal(S.marriage.status, 'married');
  assert.equal(married.stage, 'married');
}

console.log('engagement consent collapse ok: tick + wedding + prenup doors, once-only, record refund, happy long engagement in 18 countries, strain/repair, law-shaped housing, old-save and female-player money, polygamy neighbour');
