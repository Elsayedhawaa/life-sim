import assert from 'node:assert/strict';
import { createNewLifeState, createPerson, ensureExtendedState } from '../src/core/schema.js';
import { collectExtendedLifeScenes } from '../src/systems/storyLibrary.js';
import {
  introduceNpcPartner, npcPartnerRecordOf, recordFirstGrandchild,
  breakupNpcPartner, tickNpcAutonomyYearly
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
const introKeys = (S) => [...builders(S).keys()]
  .filter(k => k === 'st_child_wedding_wali' || k.startsWith('st_child_introduces_partner_'));
function advanceYear(S, child, partner) {
  S.year++; S.player.age++; child.age++; if (partner) partner.age++;
}

/* Introduced couple splits: record ends both ways, memory remains, the
   ex is never a spouse and leaves the family lists. */
{
  const { S, child } = state();
  const partner = introduceNpcPartner(S, child);
  partner.city = 'Alexandria';
  if (partner.city === child.city) partner.city = 'Giza';
  const result = breakupNpcPartner(S, child, 'distance');
  ok(result && result.partner.id === partner.id && result.stageReached === 'introduced',
    'breakup ends the introduced couple');
  ok(child.partnerRecord.stage === 'ended' && partner.partnerRecord.stage === 'ended',
    'record ended on both sides');
  ok(child.partnerRecord.endedYear === S.year && partner.partnerRecord.endedYear === S.year,
    'ended year recorded both ways');
  ok(child.maritalStatus === 'single' && partner.maritalStatus === 'single',
    'both single again on the record');
  ok(!(child.spouseIds || []).length && !(partner.spouseIds || []).length,
    'ex was never a spouse');
  ok(npcPartnerRecordOf(S, child) === null && npcPartnerRecordOf(S, partner) === null,
    'no active partner record either way');
  ok(!S.relations.inLawIds.includes(partner.id), 'ex leaves the in-law list');
  ok(partner.relationLabel === `${child.firstName}'s ex-partner`, 'ex labelled as ex');
  ok(S.people[partner.id] === partner, 'ex remains a person in the record');
  ok(child.partnerHistory?.length === 1
    && child.partnerHistory[0].partnerId === partner.id
    && child.partnerHistory[0].stageReached === 'introduced'
    && child.partnerHistory[0].reason === 'distance',
    'child keeps the ended couple in history');
  ok(partner.partnerHistory?.[0]?.partnerId === child.id, 'ex keeps the history too');
  ok((child.rel.memories || []).some(m => m.kind === 'breakup'), 'breakup remembered');
  ok(journalText(S).includes(`${child.firstName} and ${partner.fullName} split up`),
    'journal names the split');
  ok(!/married|wedding/i.test(journalText(S)), 'no wedding claimed for an ended couple');
  ok(!renderPeopleTabHtml(S).includes(partner.fullName), 'ex off the People tab');
  ok(!renderPeopleTabHtml(S, { peopleSub: 'children' }).includes(`Partner: ${partner.fullName}`),
    'Children tab no longer names the ex as partner');
  ok(breakupNpcPartner(S, child) === null, 'an ended couple cannot split twice');
  ok(recordFirstGrandchild(S, child) === null, 'no grandchild from an ended couple');
  ok(!builders(S).has('st_first_grandchild'), 'grandchild scene gate closed');
  const scene = S.activeScene || (S.sceneQueue || [])[0];
  ok(scene && scene.key.startsWith('npc_breakup_'), 'support scene queued for the split');
  scene.choices[0].effect(S);
  ok(journalText(S).includes(`Supported ${child.firstName} after the split`),
    'support choice journalled once');
  /* Same year: no stranger marriage in the autonomy pass either. */
  tickNpcAutonomyYearly(S);
  ok(!(child.spouseIds || []).length && child.maritalStatus === 'single',
    'no same-year stranger marriage after a split');
  ok(introKeys(S).length === 0, 'no new introduction in the year of the split');
}

/* Engaged couple calls it off; a married couple cannot use this path. */
{
  const { S, child } = state(52, 28, 7);
  const partner = introduceNpcPartner(S, child);
  for (let y = 0; y < 12 && child.partnerRecord.stage === 'introduced'; y++) {
    child.partnerRecord.bond = 95; partner.partnerRecord.bond = 95;
    advanceYear(S, child, partner);
    tickNpcAutonomyYearly(S);
  }
  ok(child.partnerRecord.stage === 'engaged', 'couple reached engaged');
  const result = breakupNpcPartner(S, child, 'expectations');
  ok(result?.stageReached === 'engaged', 'engagement can be called off');
  ok(journalText(S).includes('called off their engagement'), 'journal says engagement ended');
  ok(partner.relationLabel.includes('ex-fiancé'), 'ex labelled ex-fiancé');
  ok(child.partnerHistory[0].stageReached === 'engaged', 'history keeps the stage reached');
}
{
  const { S, child } = state(52, 28, 7);
  const partner = introduceNpcPartner(S, child);
  for (let y = 0; y < 15 && child.partnerRecord.stage !== 'married'; y++) {
    if (child.partnerRecord.bond != null) child.partnerRecord.bond = 95;
    if (partner.partnerRecord.bond != null) partner.partnerRecord.bond = 95;
    advanceYear(S, child, partner);
    tickNpcAutonomyYearly(S);
  }
  ok(child.partnerRecord.stage === 'married', 'couple reached married');
  ok(breakupNpcPartner(S, child) === null, 'married couple does not break up here');
  ok(child.maritalStatus === 'married' && child.spouseIds.includes(partner.id),
    'marriage untouched by the breakup path');
}

/* The yearly pass can end a strained couple on its own, and never leaves
   a half-ended record behind. */
{
  let breakups = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { S, child } = state(52, 28, seed);
    const partner = introduceNpcPartner(S, child);
    partner.residenceCountry = 'gbr';
    child.traits.reliability = 20; partner.traits.reliability = 20;
    child.traits.warmth = 30; partner.traits.warmth = 30;
    child.partnerRecord.bond = 20; partner.partnerRecord.bond = 20;
    for (let y = 0; y < 6 && child.partnerRecord.stage !== 'ended'
      && child.partnerRecord.stage !== 'married'; y++) {
      advanceYear(S, child, partner);
      tickNpcAutonomyYearly(S);
    }
    if (child.partnerRecord.stage === 'ended') {
      breakups++;
      ok(partner.partnerRecord.stage === 'ended', 'yearly split ends both sides');
      ok(child.maritalStatus === 'single' && !(child.spouseIds || []).length,
        'yearly split leaves the child single, never married to the ex');
      ok(child.partnerHistory?.some(h => h.partnerId === partner.id),
        'yearly split kept in history');
      ok(recordFirstGrandchild(S, child) === null,
        'no grandchild after a yearly split');
    } else if (child.partnerRecord.stage === 'married') {
      ok(child.spouseIds.includes(partner.id), 'marriage is to the same partner');
    }
  }
  ok(breakups > 0, `strained couples split in the yearly pass (${breakups}/40)`);
}

/* A new partner later: different person, own dates, ex still history. */
{
  const { S, child } = state();
  const ex = introduceNpcPartner(S, child);
  breakupNpcPartner(S, child, 'drift');
  advanceYear(S, child, ex);
  const keys = introKeys(S);
  ok(keys.length === 1 && keys[0] !== 'st_child_wedding_wali',
    'later introduction gets its own scene key');
  const scene = builders(S).get(keys[0])();
  const next = npcPartnerRecordOf(S, child)?.partner;
  ok(next && next.id !== ex.id, 'new partner is a different person');
  ok(scene.text.includes(next.fullName), 'scene names the new partner');
  ok(child.partnerRecord.introducedYear === S.year
    && child.partnerRecord.endedYear == null,
    'new record carries its own dates, not the ex\'s');
  ok(child.partnerHistory.length === 1
    && child.partnerHistory[0].partnerId === ex.id, 'ex still in history');
  ok(ex.partnerRecord.stage === 'ended', 'ex record stays ended');
  ok(introduceNpcPartner(S, child).id === next.id, 'restore invents no second new partner');
  const people = renderPeopleTabHtml(S);
  ok(people.includes(next.fullName) && !people.includes(ex.fullName),
    'People tab shows the new partner, not the ex');
}

/* A grandchild born before the split stays; no second one follows. */
{
  const { S, child } = state();
  const partner = introduceNpcPartner(S, child);
  const baby = recordFirstGrandchild(S, child);
  ok(baby, 'grandchild recorded while partnered');
  breakupNpcPartner(S, child, 'drift');
  ok(S.people[baby.id] === baby
    && baby.parentIds.includes(child.id) && baby.parentIds.includes(partner.id),
    'existing grandchild and both parents stay on record');
  ok(recordFirstGrandchild(S, child).id === baby.id, 'no second grandchild after the split');
}

/* Repetition cap: three ended couples, no fourth introduction scene. */
{
  const { S, child } = state();
  const partner = introduceNpcPartner(S, child);
  breakupNpcPartner(S, child, 'drift');
  child.partnerHistory.push(
    { partnerId: 'gone_1', stageReached: 'introduced', endedYear: S.year - 3, reason: 'drift' },
    { partnerId: 'gone_2', stageReached: 'introduced', endedYear: S.year - 2, reason: 'drift' }
  );
  advanceYear(S, child, partner);
  ok(introKeys(S).length === 0, 'no fourth introduction for one child');
}

/* Dynasty: continuing as the child after a split keeps the ex as
   history only, never as the new player's partner. */
{
  const { S, child } = state();
  const ex = introduceNpcPartner(S, child);
  breakupNpcPartner(S, child, 'drift');
  triggerPlayerDeath(S, 'test');
  const next = continueAsChild(S, child.id);
  ok(next, 'continuation builds');
  ok(!next.relations.partnerId && next.marriage.status === 'single',
    'ex does not continue as partner');
  ok(next.player.partnerHistory?.length === 1
    && next.people[next.player.partnerHistory[0].partnerId],
    'history continues with a remapped ex');
  ok(next.people[ex.id].role !== 'partner', 'ex is not the partner role');
}

/* Old save: an ended record with no history and no ended year still
   allows a later partner, and the ex lands in history with no invented
   year. */
{
  const { S, child } = state();
  const ex = introduceNpcPartner(S, child);
  child.partnerRecord = { partnerId: ex.id, stage: 'ended' };
  ex.partnerRecord = { partnerId: child.id, stage: 'ended' };
  child.maritalStatus = 'single'; ex.maritalStatus = 'single';
  S.sceneCounts = { st_child_wedding_wali: 1 };
  const keys = introKeys(S);
  ok(keys.length === 1 && keys[0] !== 'st_child_wedding_wali',
    'old-save ended couple does not block a later introduction');
  builders(S).get(keys[0])();
  const next = npcPartnerRecordOf(S, child)?.partner;
  ok(next && next.id !== ex.id, 'old-save child gets a new partner');
  ok(child.partnerHistory?.length === 1
    && child.partnerHistory[0].partnerId === ex.id
    && child.partnerHistory[0].endedYear === null,
    'old ex remembered with no invented ended year');
  ok(introKeys(S)[0] === keys[0], 'scene key stable after introduction (restore)');
}

console.log(`adult-child breakup ok (${checks} checks)`);
