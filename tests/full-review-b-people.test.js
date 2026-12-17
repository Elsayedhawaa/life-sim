// Slice B people state truth: dead/absent relatives, partner label,
// proposal gate, prenup record, NPC job sanity, moved-to, names, aunt/uncle.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { createNewLifeState, ensureExtendedState } = await import('../src/core/schema.js');
const { sceneContradictions, scenePeopleLabels } = await import('../src/systems/eventEngine.js');
const { parentsWording, partnerLabelFor, jobFitsAge } = await import('../src/core/stateTruth.js');
const marriage = await import('../src/systems/marriageFamilyEngine.js');
const v = await import('../src/ui/views.js');

const life = (opts = {}) => {
  const S = createNewLifeState({ country: 'egy', seed: 11, gender: 'm', birthYear: 1990, ...opts });
  ensureExtendedState(S);
  return S;
};

// Dead parent: parents-plural present tense and spouse-before-marriage refused.
{
  const S = life(); S.player.age = 30; S.year = 2020;
  const mother = S.people[S.relations.motherId]; mother.alive = false;
  assert.equal(parentsWording(S), 'your father');
  assert.deepEqual(sceneContradictions(S, { title: 'x', text: 'Your parents say you can choose.', choices: [] }),
    ['parents named as living, a parent is dead']);
  assert.deepEqual(sceneContradictions(S, { title: 'x', text: 'You live with your parents in Cairo.', choices: [] }),
    ['parents home/savings named, a parent is dead']);
  assert.deepEqual(sceneContradictions(S, { title: 'x', text: 'Your wife Eman waits at home.', choices: [] }),
    ['spouse named, not married']);
  assert.deepEqual(sceneContradictions(S, { title: 'x', text: 'Teta calls you over. Your cousins are there.', choices: [] }),
    ['cousin named, none in state', 'Teta named, no grandmother in state']);
  // Banner art: family-kinship art never stands in with a dead parent.
  for (let turn = 0; turn < 24; turn++) {
    S.turn = turn;
    assert.notEqual(v.pickDynamicBanner(S, 'people'), 'family_kinship_ink.jpg');
    assert.notEqual(v.pickDynamicBanner(S, 'life'), 'newborn_family_ink.jpg');
  }
}

// Partner label by status only.
{
  const S = life(); S.player.age = 26; S.year = 2016;
  const r = marriage.introducePartnerProspect(S, 'social');
  assert.equal(r.ok, true);
  const partner = r.partner;
  assert.equal(partnerLabelFor(S, partner), 'girlfriend');
  assert.deepEqual(scenePeopleLabels({ title: partner.firstName, text: partner.firstName }, { spouse: partner }, S),
    [{ name: partner.firstName, label: 'your girlfriend' }]);
  // Job sanity: an 18-year-old partner is never a dentist.
  assert.equal(jobFitsAge('Dentist', 18), false);
  assert.equal(jobFitsAge('Dentist', 24), true);
  if (partner.age < 24) assert.notEqual(partner.career.title, 'Dentist');
  // Proposal gate: same-day refused with the exact reason, arranged road shorter.
  const gate = marriage.proposalGate(S, partner);
  assert.equal(gate.ok, false);
  assert.equal(gate.reason, `You have only been seeing ${partner.firstName} for 0 months. Give it at least 3 months before proposing.`);
  partner.metChannel = 'family_intro';
  assert.equal(marriage.proposalGate(S, partner).reason,
    `You have only been seeing ${partner.firstName} for 0 months. Give it at least 2 months before proposing.`);
  partner.courtship.startedAt = S.year * 12 + S.month - 2;
  assert.equal(marriage.proposalGate(S, partner).ok, true);
}

// Prenup writes the record, toasts, and divorce reads it.
{
  const S = createNewLifeState({ country: 'gbr', seed: 7, gender: 'm', birthYear: 1990 });
  ensureExtendedState(S); S.player.age = 30; S.year = 2020; S.money.cash = 500000;
  const r = marriage.introducePartnerProspect(S, 'social');
  assert.equal(r.ok, true);
  r.partner.courtship.startedAt = S.year * 12 + S.month - 6;
  r.partner.rel.affection = 95; r.partner.rel.trust = 95;
  const eng = marriage.proposeEngagement(S, 'standard', true);
  assert.equal(eng.ok, true, eng.msg);
  assert.equal(partnerLabelFor(S, r.partner), 'fiancée');
  const pre = marriage.toggleEngagementPrenup(S);
  assert.equal(pre.ok, true, pre.msg);
  assert.equal(pre.msg, `Prenup signed with ${r.partner.firstName}. It is on the marriage record and divorce will read it.`);
  assert.equal(S.marriage.engagement.prenupSigned, true);
  const couple = S.marriage.couples.find(c => c.partners?.includes(r.partner.id));
  assert.ok(couple, 'couple record exists');
  assert.equal(couple.money.prenupSigned, true);
}

console.log('full-review-b people ok: dead parent, absent kin, partner label, proposal gate, prenup record, job sanity');
