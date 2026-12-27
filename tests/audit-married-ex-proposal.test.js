import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState, createPerson } from '../src/core/schema.js';
import * as mf from '../src/systems/marriageFamilyEngine.js';

/* Audit item 3: Sara married Mohammed elsewhere, yet "Sara raises
   marriage" kept dealing, proposing "Meet a partner first." A married
   ex closes the thread once, named, and deals no proposal card. */
function marriedExLife() {
  const S = ensureExtendedState(createNewLifeState({ country: 'egy', gender: 'm', seed: 33, birthYear: 1990 }));
  S.year = 2035; S.month = 7; S.player.age = 45; S.turn = 800; S.pacing = 'monthly';
  S.money.cash = 1e6; S.activeScene = null; S.sceneQueue = [];
  const intro = mf.introducePartnerProspect(S, 'family_intro');
  assert.ok(intro.ok, intro.msg);
  const ex = intro.partner;
  ex.courtship.startedAt = 2020 * 12 + 1;
  ex.rel.affection = 95;
  const husband = createPerson(S, { firstName: 'Mohammed', gender: 'm', role: 'acquaintance', birthYear: 1988 });
  S.people[husband.id] = husband;
  ex.maritalStatus = 'married'; ex.spouseIds = [husband.id];
  return [S, ex];
}
{
  const [S, ex] = marriedExLife();
  const r = mf.proposeEngagement(S, 'standard', true);
  assert.equal(r.ok, false);
  assert.equal(r.msg, `${ex.firstName} is married to someone else. There is no proposal to make.`); /* weak18-A: engine refuses in proposalGate's sentence; thread still closes once below */
  assert.equal(S.relations.partnerId, null, 'stale partner thread closed');
  assert.equal(ex.role, 'ex_partner');
}
{
  const [S] = marriedExLife();
  for (let i = 0; i < 24; i++) {
    S.month = (S.month % 12) + 1; if (S.month === 1) S.year++;
    S.turn++; S.marriage.npcOpportunityCooldownUntil = 0;
    mf.maybeNpcRelationshipOpportunity(S);
    const dealt = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean);
    assert.ok(!dealt.some(sc => /raises marriage/.test(sc.title || '')),
      'no raises-marriage card for a married former partner, month ' + i);
    S.activeScene = null; S.sceneQueue = [];
  }
  assert.equal(S.relations.partnerId, null, 'stale partner thread closed');
}
console.log('audit married-ex proposal - OK');
