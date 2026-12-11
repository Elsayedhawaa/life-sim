import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';
import {
  introduceNpcPartner, npcPartnerRecordOf, recordFirstGrandchild, tickNpcAutonomyYearly
} from '../src/systems/soulEngine.js';
import { continueAsChild, triggerPlayerDeath } from '../src/systems/healthDirectorEngine.js';
import { renderPeopleTabHtml } from '../src/ui/views.js';

let checks = 0;
const ok = (v, m) => { assert.ok(v, m); checks++; };

function state(playerAge = 52, childAge = 28, seed = 41) {
  const S = createNewLifeState({ country: 'egy', birthYear: 2023 - playerAge, seed });
  ensureExtendedState(S);
  S.player.age = playerAge; S.year = 2023; S.month = 6; S.pacing = 'monthly';
  S.money.cash = 500000; S.money.savings = 50000;
  const child = createPerson(S, {
    role: 'child', age: childAge, gender: 'f', relationLabel: 'Daughter',
    nationality: 'egy', residenceCountry: 'egy', city: S.city
  });
  child.maritalStatus = 'single'; child.spouseIds = []; child.leftHome = true;
  S.people[child.id] = child; S.relations.childIds = [child.id];
  return { S, child };
}
function builders(S) {
  const out = new Map();
  collectExtendedLifeScenes(S, (k, fn) => out.set(k, fn));
  return out;
}
const journalText = (S) => (S.journal || []).map(j => j.text || j.line || '').join('\n');

/* Introduction: a real partner person, linked both ways, not yet married,
   and no wedding journalled. */
{
  const { S, child } = state();
  const scene = builders(S).get('st_child_wedding_wali')();
  ok(scene, 'introduction scene builds for an unpartnered adult child');
  const info = npcPartnerRecordOf(S, child);
  ok(info && info.stage === 'introduced', 'partner record at introduced stage');
  const partner = info.partner;
  ok(S.people[partner.id] === partner, 'partner is a person in the record');
  ok(partner.partnerRecord.partnerId === child.id, 'record points back at the child');
  ok(S.relations.inLawIds.includes(partner.id), 'partner stands in the family list');
  ok(child.maritalStatus === 'partnered' && !(child.spouseIds || []).length,
    'child is partnered, not married, at introduction');
  ok(scene.text.includes(partner.fullName), 'scene names the recorded partner');
  ok(introduceNpcPartner(S, child).id === partner.id, 'rebuilding invents no second partner');
  const restored = builders(S).get('st_child_wedding_wali')();
  ok(restored.text.includes(partner.fullName), 'restoring the scene names the same partner');
  ok(Object.values(S.people).filter(p => p.role === 'in-law').length === 1,
    'restore records no second partner');
  scene.choices[1].effect(S);
  ok(!/marriage|wedding/i.test(journalText(S)), 'no wedding journalled at introduction');
  ok(child.maritalStatus === 'partnered', 'blessing alone does not marry the child');
  ok(renderPeopleTabHtml(S).includes(partner.fullName), 'partner visible on the People tab');
  ok(renderPeopleTabHtml(S, { peopleSub: 'children' }).includes(`Partner: ${partner.fullName}`),
    'Children tab names the partner and stage');
}

/* Progression: the same partner, engaged then married, child record
   updated by the marriage — never a stranger from the autonomy roll. */
{
  const { S, child } = state(52, 28, 7);
  const partner = introduceNpcPartner(S, child);
  const stages = [child.partnerRecord.stage];
  for (let y = 0; y < 15 && child.partnerRecord.stage !== 'married'; y++) {
    S.year++; S.player.age++; child.age++; partner.age++;
    tickNpcAutonomyYearly(S);
    if (stages[stages.length - 1] !== child.partnerRecord.stage) stages.push(child.partnerRecord.stage);
    ok(npcPartnerRecordOf(S, child)?.partner.id === partner.id,
      'partner is the same person every year');
  }
  assert.deepEqual(stages, ['introduced', 'engaged', 'married'],
    'relationship progresses introduced -> engaged -> married');
  checks++;
  ok(child.maritalStatus === 'married' && partner.maritalStatus === 'married',
    'marriage updates both records');
  ok(child.spouseIds.includes(partner.id) && partner.spouseIds.includes(child.id),
    'spouse links both ways');
  ok(child.marriageYear === S.year && partner.marriageYear === S.year, 'marriage year recorded');
  ok(partner.relationLabel === 'Son-in-law', 'partner label becomes son-in-law');
  ok(journalText(S).includes(`married ${partner.fullName}`), 'wedding journal names the partner');
}

/* Grandchild: only from a partnered/married record, and the baby is a
   recorded person with both parents, named once. */
{
  const { S, child } = state();
  ok(!builders(S).has('st_first_grandchild'), 'no grandchild scene for an unpartnered child');
  ok(recordFirstGrandchild(S, child) === null, 'no grandchild recorded without a partner record');
  const partner = introduceNpcPartner(S, child);
  ok(builders(S).has('st_first_grandchild'), 'partnered child can have the grandchild scene');
  const scene = builders(S).get('st_first_grandchild')();
  const babies = Object.values(S.people).filter(p => p.role === 'grandchild');
  ok(babies.length === 1, 'one grandchild person recorded');
  const baby = babies[0];
  assert.deepEqual([...baby.parentIds].sort(), [child.id, partner.id].sort(),
    'grandchild parents are the child and the recorded partner');
  checks++;
  ok(scene.text.includes(baby.firstName) && scene.text.includes(partner.firstName),
    'scene names the baby and both parents');
  scene.choices[1].effect(S);
  ok(journalText(S).includes(baby.firstName), 'journal names the recorded grandchild');
  builders(S).get('st_first_grandchild')();
  ok(Object.values(S.people).filter(p => p.role === 'grandchild').length === 1,
    'rebuilding the scene records no second baby');
}

/* A partner who dies ends the record; the gate closes again. */
{
  const { S, child } = state();
  const partner = introduceNpcPartner(S, child);
  partner.alive = false;
  S.year++; tickNpcAutonomyYearly(S);
  ok(child.partnerRecord.stage === 'ended', 'dead partner ends the record');
  ok(child.maritalStatus === 'single', 'child is single again on the record');
  ok(npcPartnerRecordOf(S, child) === null, 'no active partner after the death');
  ok(!builders(S).has('st_first_grandchild'), 'grandchild gate closed again');
}

/* Dynasty: continuing as the child keeps the pre-marriage partner. */
{
  const { S, child } = state();
  const partner = introduceNpcPartner(S, child);
  triggerPlayerDeath(S, 'test');
  const next = continueAsChild(S, child.id);
  ok(next, 'continuation builds');
  ok(next.relations.partnerId === partner.id, 'partner continues as the new player partner');
  ok(next.people[partner.id].role === 'partner', 'partner is not demoted to acquaintance');
  ok(next.people[partner.id].partnerRecord.partnerId === 'player',
    'partner record remapped to the new player');
  ok(next.marriage.status === 'dating', 'status follows the introduced stage');
}

console.log(`adult-child partner record ok (${checks} checks)`);
