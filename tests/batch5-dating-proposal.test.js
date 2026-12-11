// Batch5: the proposal reads the partner's own record. Consent, eligibility
// and the wedding all read proposalStanding, so no path marries a stranger,
// a married partner, a same-sex or under-age record, or a second spouse
// where the law does not allow one — and a refusal is remembered, not charged.
import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import {
  introducePartnerProspect, proposeEngagement, celebrateWedding, proposalStanding
} from '../src/systems/marriageFamilyEngine.js';

function mk(country = 'egy', gender = 'm') {
  const S = createNewLifeState({ country, gender, seed: 9, birthYear: 1998 });
  ensureExtendedState(S);
  S.year = 2024; S.month = 1; S.player.age = 26; S.activeScene = null; S.sceneQueue = [];
  S.turn = 300; S.money.cash = 5e6; S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'X', monthlyGross: 20000, performance: 70 };
  S.housing.mode = 'rent'; S.legal.military.status = 'exempt';
  return S;
}
const meet = (S, channel = 'family_intro') => {
  const r = introducePartnerProspect(S, channel);
  assert.ok(r.ok, r.msg);
  return r.partner;
};

// 1. Salonat path still works same-month, and the record is written both ways.
{
  const S = mk('egy'); const p = meet(S);
  assert.equal(p.maritalStatus, 'single');
  assert.ok(proposalStanding(S, p, 'modest').accepts, 'family introduction stands behind it');
  assert.ok(proposeEngagement(S, 'modest', true).ok);
  assert.equal(p.maritalStatus, 'engaged');
  assert.equal(p.engagedToId, 'player');
  assert.equal(S.marriage.couples[0].proposal.tier, 'modest');
  const cash = S.money.cash;
  assert.equal(proposeEngagement(S, 'modest', true).ok, false, 'no second charge while engaged');
  assert.equal(S.money.cash, cash);
  assert.ok(celebrateWedding(S).ok);
  assert.equal(p.maritalStatus, 'married');
  assert.deepEqual(p.spouseIds, ['player']);
  assert.equal(p.marriageYear, 2024);
  assert.deepEqual(S.relations.spouseIds, [p.id]);
  assert.equal(S.marriage.status, 'married');
  assert.equal(S.marriage.couples[0].stage, 'married');
  assert.match(S.journal[0].text, /Married/);
}

// 2. A partner who does not want this says so: no charge, memory + journal,
//    and asking again next month is refused without new journal spam.
{
  const S = mk('usa'); const p = meet(S, 'social');
  p.rel.affection = 25; p.rel.trust = 20;
  const cash = S.money.cash; const journals = S.journal.length;
  const r = proposeEngagement(S, 'standard', true);
  assert.equal(r.ok, false); assert.equal(r.refused, true);
  assert.equal(S.money.cash, cash, 'refusal charges nothing');
  assert.equal(S.marriage.engagement, null);
  assert.equal(p.rel.memories[0].kind, 'proposal_declined');
  assert.match(S.journal[0].text, /said not yet/);
  assert.equal(proposeEngagement(S, 'standard', true).ok, false, 'cooldown');
  assert.equal(S.journal.length, journals + 1, 'cooldown adds no journal line');
  // Time together is real: the same borderline record accepts after 14 months.
  const S2 = mk('usa'); const q = meet(S2, 'social');
  q.rel.affection = 45; q.rel.trust = 45; q.rel.chemistry = 45;
  assert.equal(proposalStanding(S2, q).accepts, false);
  q.courtship.startedAt -= 14; q.courtship.lastTimeAt = S2.year * 12 + S2.month;
  assert.equal(proposalStanding(S2, q).accepts, true);
  assert.equal(proposalStanding(S2, q).monthsTogether, 14);
}

// 3. Hard eligibility, whole class: same-sex, under-age, kin/stranger role,
//    already married to someone else — none reaches the wallet.
for (const spoil of [
  p => { p.gender = 'm'; },
  p => { p.age = 17; },
  p => { p.role = 'sibling'; },
  p => { p.maritalStatus = 'married'; p.spouseIds = ['someone_else']; },
  p => { p.maritalStatus = 'engaged'; p.engagedToId = 'someone_else'; }
]) {
  const S = mk('usa'); const p = meet(S, 'social'); spoil(p);
  const cash = S.money.cash;
  assert.equal(proposeEngagement(S, 'standard', true).ok, false);
  assert.equal(S.money.cash, cash);
  assert.equal(S.marriage.engagement, null);
}

// 4. A stale engagement cannot marry at the wedding: partner married another
//    meanwhile — no charge, no wedding journalled while unmarried.
{
  const S = mk('usa'); const p = meet(S, 'social');
  assert.ok(proposeEngagement(S, 'standard', true).ok);
  p.maritalStatus = 'married'; p.spouseIds = ['someone_else'];
  const cash = S.money.cash; const journals = S.journal.length;
  assert.equal(celebrateWedding(S).ok, false);
  assert.equal(S.money.cash, cash);
  assert.equal(S.journal.length, journals);
  assert.deepEqual(S.relations.spouseIds, []);
}

// 5. Polygamy only where the law allows, with the existing spouse's reaction
//    on the record; elsewhere the second path is closed at every door.
{
  const S = mk('egy'); S.player.religion = 'muslim';
  const first = meet(S);
  assert.ok(proposeEngagement(S, 'modest', true).ok);
  assert.ok(celebrateWedding(S).ok);
  const second = meet(S);
  second.rel.affection = 90; second.rel.trust = 90;
  assert.ok(proposeEngagement(S, 'generous', true).ok, 'knowing second-wife consent');
  assert.ok(celebrateWedding(S).ok);
  assert.deepEqual(S.relations.spouseIds, [first.id, second.id]);
  assert.equal(first.rel.memories[0].kind, 'insulted');
  assert.match(S.journal[0].text, /learned of your marriage/);
  assert.equal(S.activeScene.title, `${first.firstName} Learns of Your New Marriage`);
  assert.equal(S.marriage.couples.at(-1).polygamy.existingSpouseLearned, true);

  const U = mk('usa'); const wife = meet(U, 'social');
  assert.ok(proposeEngagement(U, 'standard', true).ok);
  assert.ok(celebrateWedding(U).ok);
  assert.equal(introducePartnerProspect(U, 'social').ok, false, 'no second meeting where illegal');
  const other = meet(mk('usa'), 'social'); // a record from elsewhere is still not a path in
  U.people[other.id] = other; U.relations.partnerId = other.id;
  assert.equal(proposeEngagement(U, 'standard', true).ok, false, 'no bigamous proposal');
  assert.deepEqual(U.relations.spouseIds, [wife.id]);
}

console.log('batch5 dating proposal ok');
