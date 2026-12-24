import assert from 'node:assert/strict';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';

/* 18. Goal/trait: family goal + partner who does not want children meet
      early: panel line, goal-screen line, one conversation scene, no
      repeat nag, marriage never blocked. */
{
  const mf = await import('../src/systems/marriageFamilyEngine.js');
  const views = await import('../src/ui/views.js');
  const S = createNewLifeState({ country: 'egy', gender: 'm', seed: 61, birthYear: 1998, ambition: 'family_dynasty' });
  ensureExtendedState(S);
  S.ambition = 'family_dynasty';
  S.year = 2026; S.month = 6; S.player.age = 28; S.turn = 400; S.pacing = 'monthly';
  S.money.cash = 5e7; S.career.employed = true;
  S.career.job = { title: 'Analyst', employer: 'X', monthlyGross: 20000, performance: 70 };
  S.housing.mode = 'rent'; S.legal.military.status = 'exempt';
  S.activeScene = null; S.sceneQueue = [];
  const intro = mf.introducePartnerProspect(S, 'family_intro');
  assert.ok(intro.ok, intro.msg);
  const partner = intro.partner;
  partner.mind = { ...(partner.mind || {}), wantsChildren: false, history: [] };
  const standing = mf.familyGoalChildrenStanding(S, partner);
  assert.equal(standing.goalActive, true);
  assert.equal(standing.wantsChildren, false);
  assert.equal(standing.conflict, true);
  assert.ok(standing.line.includes('Your goal is "Build a family that lasts", and ' + partner.firstName + ' does not want children.'));
  assert.ok(standing.line.includes('no kafala placement with you both'));
  const panel = views.renderPeopleTabHtml(S, { peopleSub: 'marriage' });
  assert.ok(panel.includes('does not want children. That means no baby together'),
    'proposal screen connects goal and trait');
  const life = views.renderLifeTabHtml(S, {});
  assert.ok(life.includes('Build a family that lasts') && life.includes('does not want children'),
    'goal screen notes partner stance');
  /* Scene deals once, ahead of cooldown, in her voice. */
  S.marriage.npcOpportunityCooldownUntil = S.year * 12 + S.month + 12;
  assert.equal(mf.maybeNpcRelationshipOpportunity(S), true, 'children scene dealt despite cooldown');
  const dealt = [S.activeScene, ...(S.sceneQueue || [])].filter(Boolean);
  const scene = dealt.find(sc => sc.childrenStance);
  assert.ok(scene, 'children stance scene dealt');
  assert.ok(scene.text.includes('"I do not want children.'));
  assert.equal(scene.choices.length, 3);
  scene.choices[0].effect(S); /* proceed knowing */
  assert.equal(partner.courtship.childrenStance.choice, 'proceed');
  assert.equal(S.relations.partnerId, partner.id, 'marriage road never blocked');
  S.activeScene = null; S.sceneQueue = [];
  S.marriage.npcOpportunityCooldownUntil = 0;
  mf.maybeNpcRelationshipOpportunity(S);
  assert.ok(![S.activeScene, ...(S.sceneQueue || [])].filter(Boolean).some(sc => sc.childrenStance),
    'no repeat nag after proceeding knowing');
  /* Kafala refusal is then no surprise, and still honest. */
  S.relations.spouseIds = [partner.id]; partner.maritalStatus = 'married';
  S.player.age = 35;
  const kaf = mf.adoptChild(S);
  assert.equal(kaf.ok, false);
  assert.equal(kaf.msg, partner.firstName + ' does not want children, so no child is placed with you both.');
  /* Inverse: wants children, no family goal — reported, no scene. */
  const S2 = createNewLifeState({ country: 'egy', gender: 'm', seed: 62, birthYear: 1998 });
  ensureExtendedState(S2); S2.ambition = 'career_wealth';
  S2.year = 2026; S2.month = 6; S2.player.age = 28; S2.activeScene = null; S2.sceneQueue = [];
  S2.goals = (S2.goals || []).filter(g => !(g.stages || []).some(st => st.check === 'has_child'));
  const intro2 = mf.introducePartnerProspect(S2, 'family_intro');
  assert.ok(intro2.ok, intro2.msg);
  intro2.partner.mind = { ...(intro2.partner.mind || {}), wantsChildren: true, history: [] };
  const inv = mf.familyGoalChildrenStanding(S2, intro2.partner);
  assert.equal(inv.inverse, true); assert.equal(inv.conflict, false); assert.equal(inv.line, '');
  assert.equal(mf.buildChildrenStanceScene(S2, intro2.partner.id), null);
  /* Age facts: wants children at 47, kafala road named, no conflict. */
  S.ambition = 'family_dynasty'; S.relations.childIds = [];
  partner.mind.wantsChildren = true; partner.age = 47;
  const aged = mf.familyGoalChildrenStanding(S, partner);
  assert.equal(aged.conflict, false);
  assert.ok(aged.line.includes('from 46 there is no baby with her own eggs'));
  assert.ok(aged.line.includes('Kafala guardianship stays open'));
}


console.log('audit family goal children stance - OK');
